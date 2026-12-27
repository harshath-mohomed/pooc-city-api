import { haversineKm } from './haversine';

const STORE = { lat: 6.939626, lng: 79.8971949 };
const KM_IN_DEGREES = 1 / ((6371 * Math.PI) / 180); // one km of latitude

describe('haversineKm', () => {
  it('is zero for the same point', () => {
    expect(haversineKm(STORE.lat, STORE.lng, STORE.lat, STORE.lng)).toBe(0);
  });

  it('measures one km of latitude as one km', () => {
    const km = haversineKm(
      STORE.lat,
      STORE.lng,
      STORE.lat + KM_IN_DEGREES,
      STORE.lng,
    );
    expect(km).toBeCloseTo(1, 5);
  });

  it('gives the same distance in both directions', () => {
    const there = haversineKm(STORE.lat, STORE.lng, 6.95, 79.92);
    const back = haversineKm(6.95, 79.92, STORE.lat, STORE.lng);
    expect(there).toBeCloseTo(back, 10);
  });

  it('measures east-west distance too', () => {
    // near 7 degrees north, one km east is a little more than 1/111.2 of a degree
    const km = haversineKm(STORE.lat, STORE.lng, STORE.lat, STORE.lng + 0.01);
    expect(km).toBeGreaterThan(1.1);
    expect(km).toBeLessThan(1.12);
  });
});
