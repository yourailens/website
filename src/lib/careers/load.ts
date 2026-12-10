import { DEFAULT_CAREERS_PAGE, type CareersBundle } from "@/data/careers";
import { CAREERS_ROLES } from "@/data/careers-roles";

/** Careers page copy and roles. All content lives in code (src/data/careers*.ts); there is no database. */
export async function getCareers(): Promise<CareersBundle> {
  return { page: { ...DEFAULT_CAREERS_PAGE }, roles: [...CAREERS_ROLES] };
}

export function publishedCareers(bundle: CareersBundle): CareersBundle {
  return { ...bundle, roles: bundle.roles.filter((role) => role.published) };
}
