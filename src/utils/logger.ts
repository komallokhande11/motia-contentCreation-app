import winston from 'winston';
import { format } from 'winston';

const { combine, timestamp, label, printf, colorize } = format;

// Custom format for console output
const consoleFormat = printf(({ level, message, label, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${label}] ${level}: ${message}`;
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  return msg;
});

// Custom format for file output
const fileFormat = printf(({ level, message, label, timestamp, ...metadata }) => {
  return JSON.stringify({
    timestamp,
    label,
    level,
    message,
    ...metadata
  });
});

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    label({ label: 'ContentCreationPipeline' })
  ),
  defaultMeta: { service: 'content-creation-pipeline' },
  transports: [
    // Console transport with colors
    new winston.transports.Console({
      format: combine(
        colorize(),
        consoleFormat
      )
    }),
    // File transport for all logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: fileFormat
    }),
    // File transport for error logs only
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: fileFormat
    })
  ]
});

// Add request logging middleware
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });
  });
  
  next();
};

// Add workflow step logging
export const logWorkflowStep = (
  stepName: string,
  workflowId: string,
  action: 'started' | 'completed' | 'failed',
  metadata?: Record<string, any>
) => {
  logger.info(`Workflow Step ${action}`, {
    step: stepName,
    workflowId,
    action,
    ...metadata
  });
};

// Add error logging with context
export const logError = (
  error: Error,
  context: string,
  metadata?: Record<string, any>
) => {
  logger.error(`Error in ${context}`, {
    error: error.message,
    stack: error.stack,
    context,
    ...metadata
  });
};

// Add performance logging
export const logPerformance = (
  operation: string,
  duration: number,
  metadata?: Record<string, any>
) => {
  logger.info(`Performance: ${operation}`, {
    operation,
    duration: `${duration}ms`,
    ...metadata
  });
};

export default logger;
