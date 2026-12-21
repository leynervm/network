import { Request, Response, NextFunction } from 'express';
import { getSystemAccessState } from '../modules/shared/systemAccess.service';

export async function verifySystemAccess(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const state = await getSystemAccessState();
    if (!state.hasAccess) {
      res.status(503).json({
        system_suspended: true,
        status: state.status,
        description: state.description,
        message: state.message,
      });
      return;
    }
    next();
  } catch {
    next();
  }
}
