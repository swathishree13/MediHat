import type {ErrorRequestHandler, RequestHandler} from 'express'
export const notFound: RequestHandler = (_req, res) => { res.status(404).json({ok: false, error: {code: 'NOT_FOUND', message: 'Route not found'}}) }
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ok: false, error: {code: 'INTERNAL', message: 'Something went wrong'}})
}
