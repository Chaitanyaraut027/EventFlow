import { createVenueSchema } from '../../src/modules/venues/venue.validation.js';
import { createSeatsSchema } from '../../src/modules/seats/seat.validation.js';
import { createEventSchema } from '../../src/modules/events/event.validation.js';
import { createCategorySchema } from '../../src/modules/ticket-categories/category.validation.js';
import { createImageSchema } from '../../src/modules/event-images/image.validation.js';
import { hashRequest } from '../../src/modules/idempotency/idempotency.service.js';

describe('Validation Schemas & Idempotency Hashing', () => {
  it('validates venue creation payload', () => {
    const valid = createVenueSchema.safeParse({
      name: 'Grand Arena',
      address: '123 Main St',
      city: 'Mumbai',
      state: 'MH',
      country: 'India',
      capacity: 5000,
    });
    expect(valid.success).toBe(true);

    const invalid = createVenueSchema.safeParse({
      name: '',
      address: '123 Main St',
      city: 'Mumbai',
      state: 'MH',
      country: 'India',
      capacity: -10,
    });
    expect(invalid.success).toBe(false);
  });

  it('validates single and bulk seat creation payloads', () => {
    expect(createSeatsSchema.safeParse({ seatNumber: 'A1', rowLabel: 'A' }).success).toBe(true);
    expect(
      createSeatsSchema.safeParse({
        seats: [{ seatNumber: 'A1' }, { seatNumber: 'A2' }],
      }).success
    ).toBe(true);
    expect(createSeatsSchema.safeParse({ seats: [] }).success).toBe(false);
  });

  it('rejects event when endDateTime is before startDateTime', () => {
    const res = createEventSchema.safeParse({
      venueId: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Tech Conf',
      eventType: 'CONFERENCE',
      startDateTime: '2027-05-10T18:00:00Z',
      endDateTime: '2027-05-10T10:00:00Z',
    });
    expect(res.success).toBe(false);
  });

  it('validates ticket category price, quantity, and sale dates', () => {
    const valid = createCategorySchema.safeParse({
      name: 'VIP',
      price: 199.99,
      totalQuantity: 100,
      saleStartDate: '2027-01-01T00:00:00Z',
      saleEndDate: '2027-05-01T00:00:00Z',
    });
    expect(valid.success).toBe(true);

    const negativePrice = createCategorySchema.safeParse({
      name: 'VIP',
      price: -5,
      totalQuantity: 100,
      saleStartDate: '2027-01-01T00:00:00Z',
      saleEndDate: '2027-05-01T00:00:00Z',
    });
    expect(negativePrice.success).toBe(false);
  });

  it('validates event image URLs', () => {
    expect(
      createImageSchema.safeParse({
        imageUrl: 'https://example.com/poster.png',
        imageType: 'POSTER',
        displayOrder: 0,
      }).success
    ).toBe(true);

    expect(
      createImageSchema.safeParse({
        imageUrl: 'not-a-valid-url',
        imageType: 'POSTER',
      }).success
    ).toBe(false);
  });

  it('produces identical SHA-256 hashes regardless of key order', () => {
    const h1 = hashRequest({ b: 2, a: 1, nested: { y: true, x: false } });
    const h2 = hashRequest({ a: 1, nested: { x: false, y: true }, b: 2 });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
