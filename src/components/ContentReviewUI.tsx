import React, { useState, useEffect } from 'react';
import { GeneratedContent, QualityCheckResult } from '../types';

interface ContentReviewUIProps {
  workflowId: string;
  generatedContent: GeneratedContent[];
  qualityResults: QualityCheckResult[];
  onApprove: (contentIds: string[]) => void;
  onReject: (contentIds: string[], reason: string) => void;
  onRequestRevision: (contentIds: string[], feedback: string) => void;
}

export const ContentReviewUI: React.FC<ContentReviewUIProps> = ({
  workflowId,
  generatedContent,
  qualityResults,
  onApprove,
  onReject,
  onRequestRevision
}) => {
  const [selectedContent, setSelectedContent] = useState<string[]>([]);
  const [rejectionReason, setRejectionReason] = useState('');
  const [revisionFeedback, setRevisionFeedback] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'quality' | 'review'>('overview');

  const handleContentSelection = (contentId: string, checked: boolean) => {
    if (checked) {
      setSelectedContent(prev => [...prev, contentId]);
    } else {
      setSelectedContent(prev => prev.filter(id => id !== contentId));
    }
  };

  const handleApprove = () => {
    if (selectedContent.length > 0) {
      onApprove(selectedContent);
      setSelectedContent([]);
    }
  };

  const handleReject = () => {
    if (selectedContent.length > 0 && rejectionReason.trim()) {
      onReject(selectedContent, rejectionReason);
      setSelectedContent([]);
      setRejectionReason('');
    }
  };

  const handleRequestRevision = () => {
    if (selectedContent.length > 0 && revisionFeedback.trim()) {
      onRequestRevision(selectedContent, revisionFeedback);
      setSelectedContent([]);
      setRevisionFeedback('');
    }
  };

  const getQualityScore = (contentId: string): number => {
    const result = qualityResults.find(qr => qr.content_id === contentId);
    return result ? result.overall_score : 0;
  };

  const getQualityColor = (score: number): string => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getQualityLabel = (score: number): string => {
    if (score >= 0.8) return 'Excellent';
    if (score >= 0.6) return 'Good';
    return 'Needs Improvement';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Content Review & Approval
          </h1>
          <p className="text-gray-600">
            Review generated content before publishing. Workflow ID: {workflowId}
          </p>
          <div className="mt-4 flex items-center space-x-4">
            <span className="text-sm text-gray-500">
              {generatedContent.length} content pieces generated
            </span>
            <span className="text-sm text-gray-500">
              {qualityResults.length} quality checks completed
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('quality')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'quality'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Quality Analysis
            </button>
            <button
              onClick={() => setActiveTab('review')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'review'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Content Review
            </button>
          </nav>
        </div>

        {/* Content Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {generatedContent.map((content) => (
              <div key={content.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {content.platform}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium ${getQualityColor(getQualityScore(content.id))}`}>
                      {getQualityLabel(getQualityScore(content.id))}
                    </span>
                    <span className="text-xs text-gray-500">
                      {(getQualityScore(content.id) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {content.title || content.topic}
                </h3>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {content.summary || content.content.substring(0, 150)}...
                </p>
                
                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <span>Generated with {content.ai_model_used}</span>
                  <span>{new Date(content.generation_timestamp).toLocaleDateString()}</span>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {content.hashtags?.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-800">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedContent.includes(content.id)}
                    onChange={(e) => handleContentSelection(content.id, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Select for action</span>
                </label>
              </div>
            ))}
          </div>
        )}

        {/* Quality Analysis Tab */}
        {activeTab === 'quality' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Quality Analysis Results</h2>
            
            <div className="space-y-6">
              {qualityResults.map((result) => {
                const content = generatedContent.find(c => c.id === result.content_id);
                return (
                  <div key={result.content_id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900">
                        {content?.platform} - {content?.title || content?.topic}
                      </h3>
                      <div className="flex items-center space-x-4">
                        <span className={`text-lg font-bold ${getQualityColor(result.overall_score)}`}>
                          {(result.overall_score * 100).toFixed(1)}%
                        </span>
                        <span className="text-sm text-gray-500">
                          {getQualityLabel(result.overall_score)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {(result.plagiarism_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500">Originality</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {(result.fact_check_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500">Fact Check</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {(result.sentiment_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500">Sentiment</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                          {(result.brand_compliance_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500">Brand Compliance</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-indigo-600">
                          {(result.overall_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-xs text-gray-500">Overall</div>
                      </div>
                    </div>
                    
                    {result.issues.length > 0 && (
                      <div className="mb-4">
                        <h4 className="font-medium text-gray-900 mb-2">Issues Found:</h4>
                        <div className="space-y-2">
                          {result.issues.map((issue, index) => (
                            <div key={index} className="flex items-start space-x-2">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                issue.severity === 'critical' ? 'bg-red-100 text-red-800' :
                                issue.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                                issue.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {issue.severity}
                              </span>
                              <div className="flex-1">
                                <div className="text-sm font-medium text-gray-900">{issue.type}</div>
                                <div className="text-sm text-gray-600">{issue.description}</div>
                                <div className="text-sm text-blue-600">{issue.suggestion}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {result.recommendations.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Recommendations:</h4>
                        <ul className="list-disc list-inside space-y-1">
                          {result.recommendations.map((rec, index) => (
                            <li key={index} className="text-sm text-gray-600">{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Content Review Tab */}
        {activeTab === 'review' && (
          <div className="space-y-6">
            {generatedContent.map((content) => (
              <div key={content.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                      {content.platform}
                    </span>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {content.title || content.topic}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium ${getQualityColor(getQualityScore(content.id))}`}>
                      {getQualityLabel(getQualityScore(content.id))}
                    </span>
                    <span className="text-xs text-gray-500">
                      {(getQualityScore(content.id) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                
                <div className="prose max-w-none mb-6">
                  <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                    {content.content}
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span>Generated with {content.ai_model_used}</span>
                  <span>{new Date(content.generation_timestamp).toLocaleString()}</span>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {content.hashtags?.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-800">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedContent.includes(content.id)}
                      onChange={(e) => handleContentSelection(content.id, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Select for action</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Panel */}
        {selectedContent.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="text-sm text-gray-600">
                {selectedContent.length} content piece(s) selected
              </div>
              
              <div className="flex items-center space-x-4">
                <button
                  onClick={handleApprove}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  ✅ Approve Selected
                </button>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Rejection reason..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  />
                  <button
                    onClick={handleReject}
                    disabled={!rejectionReason.trim()}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ❌ Reject
                  </button>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Revision feedback..."
                    value={revisionFeedback}
                    onChange={(e) => setRevisionFeedback(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                  />
                  <button
                    onClick={handleRequestRevision}
                    disabled={!revisionFeedback.trim()}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    🔄 Request Revision
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
