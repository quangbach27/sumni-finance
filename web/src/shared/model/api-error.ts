export type ApiErrorBody = {
  message: string;
  slug: string;
  details?: ApiErrorDetail[];
};

export type ApiErrorDetail = {
  entity_type?: string;
  entity_id?: string;
  error_slug: string;
  message: string;
};

export class ApiError extends Error {
  readonly slug: string;
  readonly status: number;
  readonly details: readonly ApiErrorDetail[];

  constructor(
    message: string,
    opts: { slug: string; status: number; details?: ApiErrorDetail[] },
  ) {
    super(message);
    this.name = 'ApiError';
    this.slug = opts.slug;
    this.status = opts.status;
    this.details = opts.details ?? [];
  }

  get isNetwork() {
    return this.status === 0;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isValidation() {
    return this.status === 400 || this.status === 422;
  }

  get isServerError() {
    return this.status >= 500;
  }

  hasSlug(slug: string) {
    return this.slug === slug;
  }

  /** Details for one entity, handy for mapping errors onto form fields or rows. */
  detailsFor(entityId: string) {
    return this.details.filter((d) => d.entity_id === entityId);
  }
}
