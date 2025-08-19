import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Upload, 
  Link as LinkIcon, 
  Brain, 
  FileText,
  BarChart3,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Activity,
  Target,
  Zap
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import api from '../services/api';

const Dashboard = () => {
  const [stats, setStats] = useState({
    uploadedAds: 0,
    analyzedVideos: 0,
    learnedPatterns: 0,
    creativeBriefs: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [analysisStats, creativeStats] = await Promise.all([
        api.get('/analysis/stats'),
        api.get('/creative/analytics')
      ]);

      setStats({
        uploadedAds: analysisStats.data.uploadedAds || 0,
        analyzedVideos: analysisStats.data.analyzedVideos || 0,
        learnedPatterns: analysisStats.data.learnedPatterns || 0,
        creativeBriefs: creativeStats.data.totals?.total_briefs || 0
      });

      // Simulate recent activity data
      setRecentActivity([
        { date: '2024-01-15', activity: 5 },
        { date: '2024-01-16', activity: 8 },
        { date: '2024-01-17', activity: 12 },
        { date: '2024-01-18', activity: 6 },
        { date: '2024-01-19', activity: 15 },
        { date: '2024-01-20', activity: 9 },
        { date: '2024-01-21', activity: 11 }
      ]);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Upload Best Ads',
      description: 'Upload your best-performing ads to teach the AI your style',
      icon: Upload,
      link: '/upload',
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Analyze Trending Videos',
      description: 'Analyze viral videos from TikTok, Instagram, and YouTube',
      icon: LinkIcon,
      link: '/analyze',
      color: 'bg-green-500',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Generate Creative Brief',
      description: 'Create AI-powered creative briefs in your unique style',
      icon: FileText,
      link: '/briefs',
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50'
    },
    {
      title: 'Check Style Profile',
      description: 'View your learned style patterns and preferences',
      icon: Brain,
      link: '/style',
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50'
    }
  ];

  const statCards = [
    {
      title: 'Uploaded Ads',
      value: stats.uploadedAds,
      icon: Upload,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Analyzed Videos',
      value: stats.analyzedVideos,
      icon: Activity,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Learned Patterns',
      value: stats.learnedPatterns,
      icon: Target,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      title: 'Creative Briefs',
      value: stats.creativeBriefs,
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100'
    }
  ];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="card">
                <div className="h-16 bg-gray-300 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome to Happy Face Ads Agent
        </h1>
        <p className="text-gray-600">
          Your AI-powered creative partner for faceless video ads. Upload your best ads, analyze trends, and generate content that matches your unique style.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map(({ title, value, icon: Icon, color, bgColor }) => (
          <div key={title} className="card">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${bgColor}`}>
                <Icon className={`w-6 h-6 ${color}`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{title}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Chart */}
      {recentActivity.length > 0 && (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
            <Link to="/analytics" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View Analytics →
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recentActivity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value) => [value, 'Activities']}
                />
                <Line 
                  type="monotone" 
                  dataKey="activity" 
                  stroke="#f97316" 
                  strokeWidth={2}
                  dot={{ fill: '#f97316' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quickActions.map(({ title, description, icon: Icon, link, color, bgColor }) => (
            <Link key={title} to={link} className="group">
              <div className={`card hover:shadow-md transition-shadow ${bgColor} border-2 border-transparent group-hover:border-gray-200`}>
                <div className="flex items-start">
                  <div className={`p-3 rounded-lg ${color} text-white`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="ml-4 flex-1">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">{title}</h3>
                    <p className="text-gray-600 text-sm mb-3">{description}</p>
                    <div className="flex items-center text-gray-500 group-hover:text-gray-700">
                      <span className="text-sm font-medium">Get started</span>
                      <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Getting Started Guide */}
      <div className="card bg-gradient-to-r from-primary-50 to-orange-50 border-primary-200">
        <div className="flex items-start">
          <div className="p-3 rounded-lg bg-primary-500 text-white">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="ml-4 flex-1">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Getting Started</h3>
            <p className="text-gray-600 mb-4">
              To get the most out of your AI agent, start by uploading 3-5 of your best-performing ads. 
              The AI will learn your style, humor, and creative patterns to help generate content that matches your unique voice.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/upload" className="btn-primary">
                <Upload className="w-4 h-4 mr-2" />
                Upload Ads
              </Link>
              <Link to="/style" className="btn-secondary">
                <Brain className="w-4 h-4 mr-2" />
                View Style Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;