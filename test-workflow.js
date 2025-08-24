#!/usr/bin/env node

/**
 * Test script for the Motia Content Creation Pipeline
 * This script demonstrates the complete workflow from content request to publishing
 */

const axios = require('axios');
const pretty = (o) => JSON.stringify(o, null, 2);

const BASE_URL = 'http://localhost:3000';

// Sample content request
const sampleContentRequest = {
  topic: "The Future of Artificial Intelligence in Healthcare: Transforming Patient Care and Medical Research",
  target_platforms: ["blog", "linkedin", "twitter"],
  urgency_level: "medium",
  audience: {
    demographics: "Healthcare professionals, researchers, and technology enthusiasts",
    interests: ["AI", "healthcare", "technology", "innovation", "medical research"],
    expertise_level: "intermediate"
  },
  content_type: "article",
  word_count: 1500,
  metadata: {
    industry: "healthcare",
    target_keywords: ["AI healthcare", "medical AI", "healthcare innovation"],
    content_goals: ["educate", "engage", "drive discussion"]
  }
};

async function testContentCreationWorkflow() {
  console.log('🚀 Starting Motia Content Creation Pipeline Test\n');

  try {
    // Step 1: Submit content request
    console.log('📝 Step 1: Submitting content request...');
    console.log('➡️ Request payload (POST /api/content-request):\n' + pretty(sampleContentRequest));
    const requestResponse = await axios.post(`${BASE_URL}/api/content-request`, sampleContentRequest);
    
    if (requestResponse.data.success) {
      const workflowId = requestResponse.data.data.workflow_id;
      console.log(`✅ Content request submitted successfully!`);
      console.log('⬅️ Response (POST /api/content-request):\n' + pretty(requestResponse.data));
      console.log(`🆔 Workflow ID: ${workflowId}\n`);
      
      // Step 2: Monitor workflow status
      console.log('📊 Step 2: Monitoring workflow progress...');
      let workflowStatus = 'in_progress';
      let attempts = 0;
      const maxAttempts = 10;
      
      while (workflowStatus === 'in_progress' && attempts < maxAttempts) {
        attempts++;
        console.log(`⏳ Attempt ${attempts}: Checking workflow status...`);
        
        try {
          const statusResponse = await axios.get(`${BASE_URL}/api/workflow/${workflowId}/status`);
          console.log('⬅️ Response (GET /api/workflow/status):\n' + pretty(statusResponse.data));
          workflowStatus = statusResponse.data.data.status;
          const currentStep = statusResponse.data.data.current_step;
          
          console.log(`📍 Current step: ${currentStep}`);
          console.log(`📈 Status: ${workflowStatus}`);
          
          if (workflowStatus === 'completed') {
            console.log('🎉 Workflow completed successfully!');
            break;
          } else if (workflowStatus === 'failed') {
            console.log('❌ Workflow failed!');
            console.log('Errors:', statusResponse.data.data.errors);
            break;
          }
          
          // Wait before next check
          await new Promise(resolve => setTimeout(resolve, 2000));
          
        } catch (error) {
          console.log(`⚠️  Status check failed: ${error.message}`);
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
      
      if (attempts >= maxAttempts) {
        console.log('⏰ Timeout: Workflow taking longer than expected');
      }
      
    } else {
      console.log('❌ Content request failed:', requestResponse.data.error);
    }
    
  } catch (error) {
    console.error('💥 Test failed with error:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

async function testWorkflowEndpoints() {
  console.log('\n🧪 Testing individual endpoints...\n');
  
  try {
    // Test health endpoint
    console.log('🏥 Testing health endpoint...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log(`✅ Health check: ${healthResponse.data.status}`);
    console.log('⬅️ Response (GET /health):\n' + pretty(healthResponse.data));
    
    // Test workflows list
    console.log('\n📋 Testing workflows endpoint...');
    const workflowsResponse = await axios.get(`${BASE_URL}/api/workflows`);
    console.log(`✅ Found ${workflowsResponse.data.data.length} workflows`);
    console.log('⬅️ Response (GET /api/workflows):\n' + pretty(workflowsResponse.data));
    
    /* Test invalid content request
    console.log('\n🚫 Testing invalid content request...');
    try {
      const invalidRequest = { topic: "Short" }; // Too short topic
      await axios.post(`${BASE_URL}/api/content-request`, invalidRequest);
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Invalid request properly rejected');
        console.log(`📝 Error: ${error.response.data.error}`);
      } else {
        console.log('❌ Unexpected error handling');
      }
    } */
    
  } catch (error) {
    console.error('💥 Endpoint test failed:', error.message);
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('🧪 MOTIA CONTENT CREATION PIPELINE - TEST SUITE');
  console.log('='.repeat(60));
  
  // Check if server is running
  try {
    await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running and accessible\n');
  } catch (error) {
    console.log('❌ Server is not running. Please start the application first:');
    console.log('   npm run dev');
    console.log('\nThen run this test script again.\n');
    return;
  }
  
  // Run workflow test
  await testContentCreationWorkflow();
  
  // Run endpoint tests
  await testWorkflowEndpoints();
  
  console.log('\n' + '='.repeat(60));
  console.log('🏁 Test suite completed!');
  console.log('='.repeat(60));
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testContentCreationWorkflow, testWorkflowEndpoints };
