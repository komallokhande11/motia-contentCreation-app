import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { ContentRequest, APIResponse } from '../types';
import { logWorkflowStep } from '../utils/logger';

const router = Router();

// Content request validation schema
const ContentRequestSchema = z.object({
  topic: z.string().min(10, 'Topic must be at least 10 characters long'),
  target_platforms: z.array(z.enum(['blog', 'twitter', 'linkedin', 'newsletter', 'medium'])),
  urgency_level: z.enum(['low', 'medium', 'high', 'urgent']),
  audience: z.object({
    demographics: z.string(),
    interests: z.array(z.string()),
    expertise_level: z.enum(['beginner', 'intermediate', 'expert'])
  }),
  content_type: z.enum(['article', 'social_post', 'newsletter', 'video_script']),
  word_count: z.number().min(100).max(5000).optional(),
  metadata: z.record(z.any()).optional()
});

// In-memory storage for workflow states (in production, use a database)
const workflowStates = new Map<string, any>();

// Simple delay helper
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Simulate the workflow progression in-process for local testing
function simulateWorkflowProgress(workflowId: string) {
  const steps: Array<{ name: string; durationMs: number }> = [
    { name: 'topic-research', durationMs: 1200 },
    { name: 'ai-content-generator', durationMs: 1200 },
    { name: 'quality-assurance', durationMs: 900 },
    { name: 'content-review', durationMs: 700 },
    { name: 'multi-platform-publisher', durationMs: 1000 },
    { name: 'performance-tracker', durationMs: 700 }
  ];

  console.log(`🧪 [Sim] Starting workflow simulation for ${workflowId}`);

  const runStep = (index: number) => {
    if (index >= steps.length) {
      const done = workflowStates.get(workflowId);
      if (done) {
        done.current_step = 'performance-tracker';
        done.status = 'completed';
        done.updated_at = new Date();
        workflowStates.set(workflowId, done);
        console.log(`✅ [Sim] Workflow ${workflowId} completed`);
      }
      return;
    }

    const step = steps[index];
    const current = workflowStates.get(workflowId);
    if (!current) {
      console.warn(`⚠️ [Sim] Workflow ${workflowId} not found in state map`);
      return;
    }

    current.current_step = step.name;
    current.status = 'in_progress';
    current.updated_at = new Date();
    workflowStates.set(workflowId, current);
    console.log(`➡️  [Sim] Workflow ${workflowId} -> ${step.name}`);

    setTimeout(() => runStep(index + 1), step.durationMs);
  };

  // Kick off first step on next tick
  setTimeout(() => runStep(0), 50);
}

router.post('/content-request', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = ContentRequestSchema.parse(req.body);
    
    // Generate workflow ID
    const workflowId = `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Create workflow state
    const workflowState = {
      request_id: workflowId,
      current_step: 'content-request',
      status: 'pending',
      data: validatedData,
      errors: [],
      created_at: new Date(),
      updated_at: new Date()
    };
    
    // Store workflow state
    workflowStates.set(workflowId, workflowState);
    
    // Log workflow start
    logWorkflowStep('content-request', workflowId, 'started', {
      topic: validatedData.topic,
      platforms: validatedData.target_platforms,
      urgency: validatedData.urgency_level
    });
    
    // In a real Motia implementation, this would emit the event
    // For now, we'll simulate the event emission
    console.log(`📡 Event emitted: content.request.received for workflow ${workflowId}`);
    
    // Immediately reflect first step so status checks see progress
    workflowState.current_step = 'topic-research';
    workflowState.status = 'in_progress';
    workflowState.updated_at = new Date();
    workflowStates.set(workflowId, workflowState);

    // Start simulated workflow progression asynchronously
    simulateWorkflowProgress(workflowId);
    
    // Return success response
    const response: APIResponse<{ workflow_id: string; status: string }> = {
      success: true,
      data: {
        workflow_id: workflowId,
        status: 'workflow_started'
      },
      message: 'Content request received and workflow started',
      timestamp: new Date()
    };
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('Content request validation error:', error);
    
    const response: APIResponse<null> = {
      success: false,
      error: error instanceof z.ZodError 
        ? 'Validation error: ' + error.errors.map(e => e.message).join(', ')
        : 'Internal server error',
      message: 'Content request failed validation',
      timestamp: new Date()
    };
    
    res.status(400).json(response);
  }
});

// Get workflow status
router.get('/workflow/:workflowId/status', (req: Request, res: Response) => {
  const { workflowId } = req.params;
  
  const workflowState = workflowStates.get(workflowId);
  if (!workflowState) {
    return res.status(404).json({
      success: false,
      error: 'Workflow not found',
      message: 'Workflow with the specified ID does not exist',
      timestamp: new Date()
    });
  }
  
  const response: APIResponse<any> = {
    success: true,
    data: workflowState,
    message: 'Workflow status retrieved successfully',
    timestamp: new Date()
  };
  
  res.status(200).json(response);
});

// Get all workflows
router.get('/workflows', (req: Request, res: Response) => {
  const workflows = Array.from(workflowStates.values());
  
  const response: APIResponse<any[]> = {
    success: true,
    data: workflows,
    message: `Retrieved ${workflows.length} workflows`,
    timestamp: new Date()
  };
  
  res.status(200).json(response);
});

// Cancel workflow
router.delete('/workflow/:workflowId', (req: Request, res: Response) => {
  const { workflowId } = req.params;
  
  const workflowState = workflowStates.get(workflowId);
  if (!workflowState) {
    return res.status(404).json({
      success: false,
      error: 'Workflow not found',
      message: 'Workflow with the specified ID does not exist',
      timestamp: new Date()
    });
  }
  
  // Update workflow state
  workflowState.status = 'cancelled';
  workflowState.updated_at = new Date();
  
  const response: APIResponse<{ workflow_id: string; status: string }> = {
    success: true,
    data: {
      workflow_id: workflowId,
      status: 'cancelled'
    },
    message: 'Workflow cancelled successfully',
    timestamp: new Date()
  };
  
  res.status(200).json(response);
});

export { router as ContentRequestAPI };
