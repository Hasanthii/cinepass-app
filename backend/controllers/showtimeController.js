const Showtime = require('../models/Showtime');
const Hall = require('../models/Hall');
const Seat = require('../models/Seat');

const alphabetRow = (i) => {
  let n = i;
  let s = '';
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
};

const populateShowtime = (query) => (
  query.populate('movie').populate('hall')
);

const TIME_24H_REGEX = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const TIME_12H_REGEX = /^(0?[1-9]|1[0-2])(?::([0-5]\d))?\s*([AP]M)$/i;

function parseTimeTo24Hour(timeText) {
  const input = String(timeText || '').trim();
  const as24 = input.match(TIME_24H_REGEX);
  if (as24) {
    return { hour: Number(as24[1]), minute: Number(as24[2]), normalized: `${as24[1].padStart(2, '0')}:${as24[2]}` };
  }

  const as12 = input.match(TIME_12H_REGEX);
  if (!as12) return null;
  const rawHour = Number(as12[1]);
  const minute = Number(as12[2] || 0);
  const period = as12[3].toUpperCase();
  const hour = period === 'AM' ? (rawHour === 12 ? 0 : rawHour) : (rawHour === 12 ? 12 : rawHour + 12);
  return { hour, minute, normalized: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

function parseDateOnly(dateInput) {
  if (!dateInput) return null;
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
        normalized: `${match[1]}-${match[2]}-${match[3]}`,
      };
    }
  }

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    normalized: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`,
  };
}

function getDatePartsInTimezone(dateObj, timezone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(dateObj);
  const part = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
  return { year: part('year'), month: part('month'), day: part('day') };
}

function zonedDateTimeToUTC({ year, month, day, hour, minute, timezone }) {
  const tz = timezone || 'UTC';
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const guessDate = new Date(utcGuess);
  const inZone = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(guessDate);
  const read = (type) => Number(inZone.find((p) => p.type === type)?.value || 0);
  const interpretedUTC = Date.UTC(read('year'), read('month') - 1, read('day'), read('hour'), read('minute'), read('second'));
  const diff = interpretedUTC - utcGuess;
  return new Date(utcGuess - diff);
}

function normalizeScheduleInput({ date, startTime, endTime, timezone }) {
  const parsedDate = parseDateOnly(date);
  if (!parsedDate) {
    throw new Error('Invalid date format. Use YYYY-MM-DD.');
  }

  const start = parseTimeTo24Hour(startTime);
  const end = parseTimeTo24Hour(endTime);
  if (!start || !end) {
    throw new Error('Invalid time format. Use HH:mm or h:mm AM/PM.');
  }

  const startUTC = zonedDateTimeToUTC({
    year: parsedDate.year,
    month: parsedDate.month,
    day: parsedDate.day,
    hour: start.hour,
    minute: start.minute,
    timezone: timezone || 'UTC',
  });
  const endUTC = zonedDateTimeToUTC({
    year: parsedDate.year,
    month: parsedDate.month,
    day: parsedDate.day,
    hour: end.hour,
    minute: end.minute,
    timezone: timezone || 'UTC',
  });

  if (!(startUTC instanceof Date) || Number.isNaN(startUTC.getTime()) || !(endUTC instanceof Date) || Number.isNaN(endUTC.getTime())) {
    throw new Error('Unable to parse date/time with timezone.');
  }
  if (endUTC <= startUTC) {
    throw new Error('End time must be after start time.');
  }

  return {
    normalizedDate: parsedDate.normalized,
    normalizedStartTime: start.normalized,
    normalizedEndTime: end.normalized,
    startsAtUTC: startUTC,
    endsAtUTC: endUTC,
    timezone: timezone || 'UTC',
  };
}

async function assertNoHallConflict({ hallId, showtimeIdToExclude, schedule }) {
  const existingShowtimes = await Showtime.find({
    hall: hallId,
    isActive: true,
    ...(showtimeIdToExclude ? { _id: { $ne: showtimeIdToExclude } } : {}),
  });

  const targetStart = schedule.startsAtUTC.getTime();
  const targetEnd = schedule.endsAtUTC.getTime();

  for (const st of existingShowtimes) {
    try {
      const stSchedule = normalizeScheduleInput({
        date: st.date,
        startTime: st.startTime,
        endTime: st.endTime,
        timezone: st.timezone || schedule.timezone,
      });
      const existingStart = stSchedule.startsAtUTC.getTime();
      const existingEnd = stSchedule.endsAtUTC.getTime();
      const overlaps = existingStart < targetEnd && existingEnd > targetStart;
      if (overlaps) {
        throw new Error(`Scheduling conflict: another showtime already exists in this hall from ${st.startTime} to ${st.endTime}.`);
      }
    } catch (err) {
      if (err.message.startsWith('Scheduling conflict:')) throw err;
      // Ignore malformed legacy showtimes for conflict detection.
    }
  }
}

// CREATE - POST /api/showtimes
exports.createShowtime = async (req, res) => {
  try {
    const { hall: hallId } = req.body;
    const hall = await Hall.findById(hallId);
    if (!hall) {
      return res.status(404).json({
        success: false,
        message: 'Hall not found',
      });
    }

    const schedule = normalizeScheduleInput({
      date: req.body.date,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      timezone: req.body.timezone || 'UTC',
    });
    await assertNoHallConflict({ hallId, schedule });

    const bookedSeats = Math.max(0, Number(req.body.bookedSeats) || 0);
    const availableSeats = Math.max(0, hall.capacity - bookedSeats);

    const showtime = new Showtime({
      ...req.body,
      date: new Date(`${schedule.normalizedDate}T00:00:00.000Z`),
      startTime: schedule.normalizedStartTime,
      endTime: schedule.normalizedEndTime,
      timezone: schedule.timezone,
      startsAtUTC: schedule.startsAtUTC,
      endsAtUTC: schedule.endsAtUTC,
      bookedSeats,
      availableSeats,
    });
    await showtime.save();

    // Auto-generate seats
    const hallForSeats = hall;
    if (hallForSeats) {
      const capacity = hallForSeats.capacity || 0;
      const seatsPerRow = 8;
      const rowsNeeded = Math.max(1, Math.ceil(capacity / seatsPerRow));
      const price = typeof showtime.price === 'number' ? showtime.price : hallForSeats.pricePerSeat;

      const docs = [];
      for (let r = 0; r < rowsNeeded; r += 1) {
        const rowLabel = alphabetRow(r);
        for (let c = 1; c <= seatsPerRow; c += 1) {
          const index = r * seatsPerRow + c;
          if (index > capacity) break;
          docs.push({
            showtime: showtime._id,
            hall: hallId,
            row: rowLabel,
            seatNumber: c,
            seatCode: `${rowLabel}${c}`,
            status: 'available',
            price,
          });
        }
      }
      if (docs.length > 0) {
        await Seat.insertMany(docs, { ordered: false });
      }
    }

    const created = await populateShowtime(Showtime.findById(showtime._id));
    return res.status(201).json({
      success: true,
      message: 'Showtime created and seats generated successfully',
      data: created,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ALL - GET /api/showtimes
exports.getAllShowtimes = async (req, res) => {
  try {
    const { movieId, hallId, date, fromDate, toDate } = req.query;
    const filter = { isActive: true };
    if (movieId) filter.movie = movieId;
    if (hallId) filter.hall = hallId;
    if (fromDate || toDate) {
      filter.date = {};
      if (fromDate) filter.date.$gte = new Date(`${fromDate}T00:00:00.000Z`);
      if (toDate) filter.date.$lte = new Date(`${toDate}T23:59:59.999Z`);
    } else if (date) {
      filter.date = {
        $gte: new Date(`${date}T00:00:00.000Z`),
        $lte: new Date(`${date}T23:59:59.999Z`),
      };
    }

    const showtimes = await populateShowtime(
      Showtime.find(filter).sort({ startsAtUTC: 1, date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ONE - GET /api/showtimes/:id
exports.getShowtimeById = async (req, res) => {
  try {
    const showtime = await populateShowtime(Showtime.findById(req.params.id));
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Showtime fetched successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ BY HALL - GET /api/showtimes/hall/:hallId
exports.getShowtimesByHall = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = { hall: req.params.hallId, isActive: true };
    if (date) {
      filter.date = {
        $gte: new Date(`${date}T00:00:00.000Z`),
        $lte: new Date(`${date}T23:59:59.999Z`),
      };
    }
    const showtimes = await populateShowtime(
      Showtime.find(filter).sort({ startsAtUTC: 1, date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ BY MOVIE - GET /api/showtimes/movie/:movieId
exports.getShowtimesByMovie = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = { movie: req.params.movieId, isActive: true };
    if (date) {
      filter.date = {
        $gte: new Date(`${date}T00:00:00.000Z`),
        $lte: new Date(`${date}T23:59:59.999Z`),
      };
    }
    const showtimes = await populateShowtime(
      Showtime.find(filter).sort({ startsAtUTC: 1, date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// UPDATE - PUT /api/showtimes/:id
exports.updateShowtime = async (req, res) => {
  try {
    const existing = await Showtime.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }

    const hallId = req.body.hall || existing.hall;
    const hall = await Hall.findById(hallId);
    if (!hall) {
      return res.status(404).json({
        success: false,
        message: 'Hall not found',
      });
    }

    const schedule = normalizeScheduleInput({
      date: req.body.date || existing.date,
      startTime: req.body.startTime || existing.startTime,
      endTime: req.body.endTime || existing.endTime,
      timezone: req.body.timezone || existing.timezone || 'UTC',
    });
    await assertNoHallConflict({ hallId, showtimeIdToExclude: existing._id, schedule });

    const bookedSeats = req.body.bookedSeats === undefined
      ? (Number(existing.bookedSeats) || 0)
      : Math.max(0, Number(req.body.bookedSeats) || 0);
    const availableSeats = Math.max(0, hall.capacity - bookedSeats);

    const payload = {
      ...req.body,
      hall: hallId,
      date: new Date(`${schedule.normalizedDate}T00:00:00.000Z`),
      startTime: schedule.normalizedStartTime,
      endTime: schedule.normalizedEndTime,
      timezone: schedule.timezone,
      startsAtUTC: schedule.startsAtUTC,
      endsAtUTC: schedule.endsAtUTC,
      bookedSeats,
      availableSeats,
    };

    const showtime = await populateShowtime(
      Showtime.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
    );

    const seatPrice = Number(showtime.price) || Number(hall.pricePerSeat) || 0;
    await Seat.updateMany({ showtime: showtime._id }, { $set: { hall: hallId, price: seatPrice } });

    return res.status(200).json({
      success: true,
      message: 'Showtime updated successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE - DELETE /api/showtimes/:id
exports.deleteShowtime = async (req, res) => {
  try {
    const showtime = await Showtime.findByIdAndDelete(req.params.id);
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }

    // Delete associated seats
    await Seat.deleteMany({ showtime: req.params.id });

    return res.status(200).json({
      success: true,
      message: 'Showtime deleted successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
