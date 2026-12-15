
export interface AnalyticsBaseResponse {
  siteId: string;
  fromUtc: number;
  toUtc: number;
}

export interface FootfallResponse extends AnalyticsBaseResponse {
  footfall: number;
}

export interface DwellResponse extends AnalyticsBaseResponse {
  avgDwellMinutes: number;
  dwellRecords: number;
}

export interface OccupancyBucket {
  utc: number;
  local: string;
  avg: number;
}

export interface OccupancyResponse extends AnalyticsBaseResponse {
  timezone: string;
  buckets: OccupancyBucket[];
}

export interface DemographicsBucket {
  utc: number;
  local: string;
  male: number;
  female: number;
}

export interface DemographicsResponse extends AnalyticsBaseResponse {
  timezone: string;
  buckets: DemographicsBucket[];
}
