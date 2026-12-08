// Checks the body of a "save configuration" request before it reaches the database.
// Returns { value } with clean numbers, or { errors } with a message per field.

const DIMENSIONS = ['length', 'width', 'height'];

export function validateConfiguration(body, product) {
  const errors = {};
  const value = {};

  if (!body || typeof body !== 'object') {
    return { errors: { body: 'Request body must be a JSON object' } };
  }

  for (const field of DIMENSIONS) {
    const raw = body[field];
    const num = Number(raw);

    if (raw === undefined || raw === null || raw === '') {
      errors[field] = `${field} is required`;
    } else if (!Number.isInteger(num)) {
      errors[field] = `${field} must be a whole number of millimetres`;
    } else if (num < product.min_dimension_mm || num > product.max_dimension_mm) {
      errors[field] =
        `${field} must be between ${product.min_dimension_mm} and ${product.max_dimension_mm} mm`;
    } else {
      value[field] = num;
    }
  }

  const textureId = Number(body.textureId);
  if (!Number.isInteger(textureId) || textureId <= 0) {
    errors.textureId = 'textureId must be a valid texture id';
  } else {
    value.textureId = textureId;
  }

  return Object.keys(errors).length ? { errors } : { value };
}
