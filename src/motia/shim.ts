export interface StepContext {
  workflowId: string;
  eventData: any;
}

export interface StepEvent {
  type: string;
  data?: any;
}

export interface StepResult {
  success: boolean;
  data?: any;
  error?: Error;
  events?: StepEvent[];
}

export abstract class BaseStep {
  abstract execute(context: StepContext): Promise<StepResult>;
}


