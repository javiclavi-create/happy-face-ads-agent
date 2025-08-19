import React, { useState } from 'react';
import { Plus, Link as LinkIcon, Play, Trash2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const AnalyzeUrls = () => {
  const [urls, setUrls] = useState(['']);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState([]);
  const [notes, setNotes] = useState('');

  const addUrlField = () => {
    setUrls([...urls, '']);
  };

  const removeUrlField = (index) => {
    setUrls(urls.filter((_, i) => i !== index));
  };

  const updateUrl = (index, value) => {
    const newUrls = [...urls];
    newUrls[index] = value;
    setUrls(newUrls);
  };

  const analyzeUrls = async () => {
    const validUrls = urls.filter(url => url.trim());
    
    if (validUrls.length === 0) {
      toast.error('Please enter at least one URL');
      return;
    }

    setAnalyzing(true);
    setResults([]);

    try {
      const response = await api.post('/analysis/video-urls/batch', {
        urls: validUrls,
        notes
      });

      if (response.data.success) {
        setResults(response.data.results);
        const successful = response.data.results.filter(r => r.success).length;
        toast.success(`Successfully analyzed ${successful} of ${validUrls.length} URLs`);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze URLs');
    } finally {
      setAnalyzing(false);
    }
  };

  const platforms = {
    tiktok: 'bg-black text-white',
    instagram: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white',
    youtube: 'bg-red-500 text-white',
    twitter: 'bg-blue-500 text-white',
    other: 'bg-gray-500 text-white'
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Analyze Trending Videos</h1>
        <p className="text-gray-600">
          Analyze viral videos from TikTok, Instagram, YouTube and other platforms to learn trending creative patterns
        </p>
      </div>

      {/* URL Input Form */}
      <div className="card mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Video URLs to Analyze</h2>
        
        <div className="space-y-3 mb-4">
          {urls.map((url, index) => (
            <div key={index} className="flex gap-3">
              <input
                type="url"
                value={url}
                onChange={(e) => updateUrl(index, e.target.value)}
                placeholder="https://www.tiktok.com/@username/video/..."
                className="input-field flex-1"
              />
              {urls.length > 1 && (
                <button
                  onClick={() => removeUrlField(index)}
                  className="p-2 text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={addUrlField}
          className="btn-secondary mb-4 flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Another URL
        </button>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="textarea-field"
            rows={3}
            placeholder="Add any context about why you're analyzing these videos..."
          />
        </div>

        <button
          onClick={analyzeUrls}
          disabled={analyzing || !urls.some(url => url.trim())}
          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {analyzing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Analyzing Videos...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Analyze URLs
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Analysis Results</h2>
          
          {results.map((result, index) => (
            <div key={index} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 flex items-center mr-3"
                    >
                      <ExternalLink className="w-4 h-4 mr-1" />
                      View Original
                    </a>
                    {result.analysis?.platform && (
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        platforms[result.analysis.platform] || platforms.other
                      }`}>
                        {result.analysis.platform}
                      </span>
                    )}
                  </div>
                  
                  {result.analysis?.videoInfo?.title && (
                    <h3 className="font-medium text-gray-900 mb-2">
                      {result.analysis.videoInfo.title}
                    </h3>
                  )}
                </div>

                <div className="flex items-center">
                  {result.success ? (
                    <div className="text-green-600 text-sm font-medium">✓ Analyzed</div>
                  ) : (
                    <div className="text-red-600 text-sm font-medium">✗ Failed</div>
                  )}
                </div>
              </div>

              {result.success && result.analysis?.analysisData ? (
                <div className="space-y-3">
                  {result.analysis.analysisData.contentFormat && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-1">Content Format</h4>
                      <p className="text-sm text-gray-600">{result.analysis.analysisData.contentFormat}</p>
                    </div>
                  )}
                  
                  {result.analysis.analysisData.visualStyle && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-1">Visual Style</h4>
                      <p className="text-sm text-gray-600">{result.analysis.analysisData.visualStyle}</p>
                    </div>
                  )}
                  
                  {result.analysis.analysisData.trendingPatterns && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-1">Trending Patterns</h4>
                      <p className="text-sm text-gray-600">{result.analysis.analysisData.trendingPatterns}</p>
                    </div>
                  )}

                  {result.analysis.styleElements && result.analysis.styleElements.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Extracted Style Elements</h4>
                      <div className="flex flex-wrap gap-2">
                        {result.analysis.styleElements.slice(0, 5).map((element, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                          >
                            {element.content}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : result.error && (
                <div className="text-red-600 text-sm">
                  Error: {result.error}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Help Section */}
      <div className="card bg-green-50 border-green-200 mt-8">
        <h3 className="text-lg font-medium text-green-900 mb-3">📹 Supported Platforms</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <h4 className="font-medium text-green-800 mb-2">Fully Supported:</h4>
            <ul className="text-green-700 space-y-1">
              <li>• TikTok videos and trends</li>
              <li>• Instagram Reels and posts</li>
              <li>• YouTube videos and Shorts</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-green-800 mb-2">Partially Supported:</h4>
            <ul className="text-green-700 space-y-1">
              <li>• Twitter/X videos</li>
              <li>• Facebook videos</li>
              <li>• Other video platforms</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-green-200">
          <h4 className="font-medium text-green-800 mb-2">💡 Tips for Best Results:</h4>
          <ul className="text-green-700 space-y-1 text-sm">
            <li>• Analyze videos that are similar to your target style</li>
            <li>• Focus on recent viral content for current trends</li>
            <li>• Include videos from your target industry when possible</li>
            <li>• Add context notes about why you chose specific videos</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AnalyzeUrls;