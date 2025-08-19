import React, { useState, useEffect } from 'react';
import { Brain, Target, Lightbulb, TrendingUp, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const StyleLearning = () => {
  const [styleProfile, setStyleProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [learning, setLearning] = useState(false);

  useEffect(() => {
    fetchStyleProfile();
  }, []);

  const fetchStyleProfile = async () => {
    try {
      const response = await api.get('/style/profile');
      setStyleProfile(response.data);
    } catch (error) {
      console.error('Error fetching style profile:', error);
      toast.error('Failed to load style profile');
    } finally {
      setLoading(false);
    }
  };

  const triggerLearning = async () => {
    setLearning(true);
    try {
      const response = await api.post('/style/learn');
      if (response.data.success) {
        toast.success('Style learning completed successfully!');
        fetchStyleProfile(); // Refresh the profile
      }
    } catch (error) {
      console.error('Error triggering learning:', error);
      toast.error('Failed to learn from patterns');
    } finally {
      setLearning(false);
    }
  };

  const formatStyleElements = (elements) => {
    if (!elements || elements.length === 0) {
      return 'No patterns learned yet';
    }
    
    return elements.slice(0, 3).map(el => el.key_phrase || 'Pattern').join(', ');
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/3 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="card">
                <div className="h-40 bg-gray-300 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!styleProfile) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No style data available</h3>
          <p className="text-gray-600">Upload some ads first to start learning your style</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Style Learning</h1>
          <p className="text-gray-600">
            View your learned creative patterns and style profile
          </p>
        </div>
        <button
          onClick={triggerLearning}
          disabled={learning}
          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {learning ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Learning...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Update Learning
            </>
          )}
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{styleProfile.totalPatterns}</h3>
          <p className="text-gray-600">Total Patterns Learned</p>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Brain className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {Math.round(styleProfile.overallConfidence * 100)}%
          </h3>
          <p className="text-gray-600">Confidence Score</p>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <TrendingUp className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {new Date(styleProfile.lastUpdated).toLocaleDateString()}
          </h3>
          <p className="text-gray-600">Last Updated</p>
        </div>
      </div>

      {/* Style Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Visual Style */}
        <div className="card">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Visual Style</h3>
          </div>
          
          <div className="space-y-3">
            {styleProfile.visualstyle && styleProfile.visualstyle.length > 0 ? (
              styleProfile.visualstyle.slice(0, 3).map((pattern, index) => (
                <div key={index} className="p-3 bg-blue-50 rounded-lg">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-blue-900">{pattern.key_phrase}</h4>
                    <span className="text-xs text-blue-600">
                      {Math.round(pattern.effectiveness_score * 100)}% effective
                    </span>
                  </div>
                  {pattern.value_data?.insight && (
                    <p className="text-blue-800 text-sm">{pattern.value_data.insight}</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 italic">No visual patterns learned yet</p>
            )}
          </div>
        </div>

        {/* Writing Voice */}
        <div className="card">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Writing Voice</h3>
          </div>
          
          <div className="space-y-3">
            {styleProfile.writingvoice && styleProfile.writingvoice.length > 0 ? (
              styleProfile.writingvoice.slice(0, 3).map((pattern, index) => (
                <div key={index} className="p-3 bg-green-50 rounded-lg">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-green-900">{pattern.key_phrase}</h4>
                    <span className="text-xs text-green-600">
                      {Math.round(pattern.effectiveness_score * 100)}% effective
                    </span>
                  </div>
                  {pattern.value_data?.insight && (
                    <p className="text-green-800 text-sm">{pattern.value_data.insight}</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 italic">No writing patterns learned yet</p>
            )}
          </div>
        </div>

        {/* Humor Style */}
        <div className="card">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Humor Style</h3>
          </div>
          
          <div className="space-y-3">
            {styleProfile.humorstyle && styleProfile.humorstyle.length > 0 ? (
              styleProfile.humorstyle.slice(0, 3).map((pattern, index) => (
                <div key={index} className="p-3 bg-yellow-50 rounded-lg">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-yellow-900">{pattern.key_phrase}</h4>
                    <span className="text-xs text-yellow-600">
                      {Math.round(pattern.effectiveness_score * 100)}% effective
                    </span>
                  </div>
                  {pattern.value_data?.insight && (
                    <p className="text-yellow-800 text-sm">{pattern.value_data.insight}</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 italic">No humor patterns learned yet</p>
            )}
          </div>
        </div>

        {/* Content Structure */}
        <div className="card">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Content Structure</h3>
          </div>
          
          <div className="space-y-3">
            {styleProfile.contentstructure && styleProfile.contentstructure.length > 0 ? (
              styleProfile.contentstructure.slice(0, 3).map((pattern, index) => (
                <div key={index} className="p-3 bg-purple-50 rounded-lg">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium text-purple-900">{pattern.key_phrase}</h4>
                    <span className="text-xs text-purple-600">
                      {Math.round(pattern.effectiveness_score * 100)}% effective
                    </span>
                  </div>
                  {pattern.value_data?.insight && (
                    <p className="text-purple-800 text-sm">{pattern.value_data.insight}</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 italic">No structure patterns learned yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Learning Instructions */}
      {styleProfile.totalPatterns < 5 && (
        <div className="card bg-amber-50 border-amber-200">
          <div className="flex items-start">
            <div className="p-3 rounded-lg bg-amber-100">
              <Lightbulb className="w-6 h-6 text-amber-600" />
            </div>
            <div className="ml-4 flex-1">
              <h3 className="text-lg font-medium text-amber-900 mb-2">
                Improve Your Style Learning
              </h3>
              <p className="text-amber-800 mb-4">
                Upload more of your best-performing ads to improve the AI's understanding of your unique style. 
                The more examples you provide, the better the AI can match your creative patterns.
              </p>
              <div className="flex flex-wrap gap-2">
                <a href="/upload" className="btn-primary">
                  Upload More Ads
                </a>
                <a href="/analyze" className="btn-secondary">
                  Analyze Trending Videos
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StyleLearning;