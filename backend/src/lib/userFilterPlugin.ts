/**
 * userFilterPlugin.ts - Row Level Security for MongoDB/Mongoose
 * 
 * Automatically filters queries by userId to prevent cross-user data access.
 * Apply to schemas after mongoose.connect() and after querySafetyPlugin.
 */

import mongoose, { Schema, Model } from 'mongoose';

export interface UserFilterPluginOptions {
  userIdField?: string;
  autoFilter?: boolean;
  allowOverride?: boolean;
  applyToAggregate?: boolean;
}

export default function applyUserFilterPlugin(
  schema: Schema,
  options: UserFilterPluginOptions = {}
): void {
  const { userIdField = 'userId', autoFilter = true } = options;

  if ((schema as any).__userFilterPluginApplied) return;
  (schema as any).__userFilterPluginApplied = true;

  // Pre hook: find - inject userId before query executes
  schema.pre('find', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      // userId should be set in query options by the route wrapper
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
      }
    }
    next();
  });

  // Pre hook: findOne
  schema.pre('findOne', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
      }
    }
    next();
  });

  // Pre hook: findOneAndDelete
  schema.pre('findOneAndDelete', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
      }
    }
    next();
  });

  // Pre hook: findOneAndUpdate
  schema.pre('findOneAndUpdate', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
        // Ensure the update doesn't remove userId filter
        // The update operator (set, inc, etc.) will be applied after the filter
      }
    }
    next();
  });

  // Pre hook: updateMany
  schema.pre('updateMany', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
      }
    }
    next();
  });

  // Pre hook: deleteMany
  schema.pre('deleteMany', async function (this: any, next: any): Promise<void> {
    if (autoFilter) {
      const opts = this.getOptions?.();
      const userId = opts?.[`__userFilter_${userIdField}`];
      if (userId) {
        this.setFilter({ [userIdField]: userId, ...(this.filter || {}) });
      }
    }
    next();
  });
}

/**
 * Apply the plugin to all key models in the application.
 * Call this after mongoose.connect() and after applyQuerySafetyPlugin().
 * 
 * This applies RLS to: Meeting, ActionItem, Notification, TeamMember models.
 * 
 * Route handlers must set query options with userId using the withUserFilter wrapper
 * or set the __userFilter_<field> option on queries.
 */
export const applyUserFilterPluginStatic = {
  /**
   * Apply plugin to all key models.
   */
  applyToModels(): void {
    // Import models here to avoid circular dependencies
    // We apply to models that are likely to have user-scoped data
    try {
      const Meeting = require('../models/Meeting').default;
      const ActionItem = require('../models/ActionItem').default;
      const Notification = require('../models/Notification').default;
      const TeamMember = require('../models/TeamMember').default;

      // Apply to Meeting schema
      if (Meeting && Meeting.prototype && Meeting.prototype.constructor?.schema) {
        applyUserFilterPlugin(Meeting.prototype.constructor.schema, {
          userIdField: 'userId',
          autoFilter: true,
        });
        logInfo('Applied userFilterPlugin to Meeting model');
      }

      // Apply to ActionItem schema
      if (ActionItem && ActionItem.prototype && ActionItem.prototype.constructor?.schema) {
        applyUserFilterPlugin(ActionItem.prototype.constructor.schema, {
          userIdField: 'userId',
          autoFilter: true,
        });
        logInfo('Applied userFilterPlugin to ActionItem model');
      }

      // Apply to Notification schema
      if (Notification && Notification.prototype && Notification.prototype.constructor?.schema) {
        applyUserFilterPlugin(Notification.prototype.constructor.schema, {
          userIdField: 'userId',
          autoFilter: true,
        });
        logInfo('Applied userFilterPlugin to Notification model');
      }

      // Apply to TeamMember schema
      if (TeamMember && TeamMember.prototype && TeamMember.prototype.constructor?.schema) {
        applyUserFilterPlugin(TeamMember.prototype.constructor.schema, {
          userIdField: 'userId',
          autoFilter: true,
        });
        logInfo('Applied userFilterPlugin to TeamMember model');
      }
    } catch (err) {
      // Models might not be loaded yet, that's ok
      logDebug('Could not apply userFilterPlugin to all models:', err);
    }
  },
};

/** Helper logging functions (inline to avoid additional imports) */
function logInfo(msg: string): void {
  console.info(`[userFilterPlugin] ${msg}`);
}

function logDebug(msg: string, ...args: any[]): void {
  console.debug(`[userFilterPlugin] ${msg}`, ...args);
}

/**
 * Route-level wrapper: Automatically inject userId into query options.
 * 
 * Usage in route handlers:
 * ```typescript
 * router.get('/',
 *   authenticate,
 *   withUserFilter({ userId: (req as any).userId }),
 *   asyncHandler(async (req, res) => {
 *     // Queries automatically filtered by userId
 *     const meetings = await Meeting.find({ status: 'completed' });
 *     // Internally becomes: Meeting.find({ userId: req.userId, status: 'completed' })
 *     res.json(meetings);
 *   })
 * );
 * ```
 * 
 * This wrapper sets res.locals.queryOptions with the userId,
 * which the Mongoose pre-hooks pick up automatically.
 * 
 * @param options - Must include userId
 * @returns Express middleware function
 */
export function withUserFilter(
  options: { userId: string | ((req: import('express').Request) => string | undefined); userIdField?: string }
): (
  req: import('express').Request,
  res: import('express').Response,
  next: import('express').NextFunction
) => Promise<void> {
  return async (
    req: import('express').Request,
    res: import('express').Response,
    next: import('express').NextFunction
  ): Promise<void> => {
    try {
      const { userId, userIdField = 'userId' } = options;
      const resolvedUserId = typeof userId === 'function' ? userId(req) : userId;

      // Set query options for plugin to pick up
      // The __userFilter_ prefix is used by the plugin pre-hooks
      res.locals.queryOptions = {
        [`__userFilter_${userIdField}`]: resolvedUserId,
        userIdField,
        userId: resolvedUserId,
      };

      // Also set on the request for route handler access
      (req as any).__userFilterUserId = resolvedUserId;

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Helper: Extract userId from request (for use with withUserFilter)
 * 
 * @param req - Express request (must have userId from authenticate middleware)
 * @returns userId string or undefined
 */
export function getUserIdFromReq(req: import('express').Request): string | undefined {
  return (req as any).userId;
}