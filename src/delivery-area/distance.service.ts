/** How far a place is from the store. Today a straight line, later maybe a routing service. */
export abstract class DistanceService {
  abstract kmFromStore(lat: number, lng: number): Promise<number>;
}
