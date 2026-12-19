export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const respond = (res, data, message = 'Success', status = 200) =>
  res.status(status).json({ success: true, message, data });
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
