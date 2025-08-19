import React from 'react';
import { BarChart3, TrendingUp, Target, Activity } from 'lucide-react';

const Analytics = () => {
  // Mock data for demonstration
  const mockStats = {
    uploadedAds: 12,
    analyzedVideos: 8,
    learnedPatterns: 45,
    creativeBriefs: 6
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics</h1>
        <p className="text-gray-600">
          Track your usage and see how your style learning is progressing
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <BarChart3 className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{mockStats.uploadedAds}</h3>
          <p className="text-gray-600">Uploaded Ads</p>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Activity className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{mockStats.analyzedVideos}</h3>
          <p className="text-gray-600">Analyzed Videos</p>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{mockStats.learnedPatterns}</h3>
          <p className="text-gray-600">Learned Patterns</p>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <TrendingUp className="w-6 h-6 text-orange-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{mockStats.creativeBriefs}</h3>
          <p className="text-gray-600">Creative Briefs</p>
        </div>
      </div>

      {/* Coming Soon */}
      <div className="card text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Advanced Analytics Coming Soon</h3>
        <p className="text-gray-600 mb-6">
          We're working on detailed analytics including style learning progress, 
          pattern effectiveness tracking, and creative performance insights.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto text-left">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Style Evolution</h4>
            <p className="text-blue-700 text-sm">Track how your learned style patterns evolve over time</p>
          </div>
          
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-semibold text-green-900 mb-2">Pattern Effectiveness</h4>
            <p className="text-green-700 text-sm">See which creative patterns are most successful</p>
          </div>
          
          <div className="p-4 bg-purple-50 rounded-lg">
            <h4 className="font-semibold text-purple-900 mb-2">Usage Insights</h4>
            <p className="text-purple-700 text-sm">Understand your content creation patterns and habits</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;