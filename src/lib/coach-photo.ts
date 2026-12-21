export function coachPhotoUrl(version?: number): string {
  return version ? `/foto-coach.jpg?v=${version}` : "/foto-coach.jpg";
}
