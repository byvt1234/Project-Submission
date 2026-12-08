import mongoose from 'mongoose';

const reservationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hotel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hotel',
      required: true,
      index: true,
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    checkIn: {
      type: Date,
      required: true,
    },
    checkOut: {
      type: Date,
      required: true,
    },
    guests: {
      adults: { type: Number, required: true, min: 1 },
      children: { type: Number, default: 0, min: 0 },
    },
    nights: {
      type: Number,
      required: true,
      min: 1,
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['confirmed', 'checked_in', 'cancelled', 'completed'],
      default: 'confirmed',
      index: true,
    },
    cancelledAt: Date,
  },
  { timestamps: true },
);

reservationSchema.index({ room: 1, checkIn: 1, checkOut: 1, status: 1 });
reservationSchema.index({ user: 1, createdAt: -1 });

reservationSchema.pre('validate', function validateDates(next) {
  if (this.checkIn && this.checkOut && this.checkOut <= this.checkIn) {
    return next(new Error('체크아웃은 체크인 이후여야 합니다.'));
  }

  return next();
});

export const Reservation = mongoose.model('Reservation', reservationSchema);
