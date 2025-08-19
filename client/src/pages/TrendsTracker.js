import React, { useState } from 'react';
import { Plus, TrendingUp, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const TrendsTracker = () => {
  const [trends, setTrends] = useState([
    {
      id: 1,
      trend_name: 'Text-Heavy Hooks',
      trend_description: 'Using large, bold text overlays in the first 3 seconds to grab attention',
      industry: 'E-commerce',
      trend_type: 'visual',
      effectiveness: 'high',
      status: 'active',
      notes: 'Works especially well for product demos',
      examples: ['Text reveals product benefits', 'Question-based hooks'],
      created_at: '2024-01-15'
    },
    {
      id: 2,
      trend_name: 'Quick Cut Editing',
      trend_description: 'Fast-paced editing with cuts every 1-2 seconds to maintain attention',
      industry: 'All',
      trend_type: 'format',
      effectiveness: 'high',
      status: 'active',
      notes: 'Essential for TikTok and Instagram Reels',
      examples: ['Jump cuts between scenes', 'Quick product reveals'],
      created_at: '2024-01-12'
    }
  ]);

  const [showModal, setShowModal] = useState(false);
  const [editingTrend, setEditingTrend] = useState(null);
  const [newTrend, setNewTrend] = useState({
    trend_name: '',
    trend_description: '',
    industry: '',
    trend_type: 'format',
    effectiveness: 'medium',
    notes: '',
    examples: [''],
    status: 'active'
  });

  const handleSaveTrend = () => {
    if (!newTrend.trend_name || !newTrend.trend_description) {
      toast.error('Please fill in trend name and description');
      return;
    }

    if (editingTrend) {
      // Update existing trend
      setTrends(trends.map(t => t.id === editingTrend.id ? { ...newTrend, id: editingTrend.id } : t));
      toast.success('Trend updated successfully');
    } else {
      // Add new trend
      const trend = {
        ...newTrend,
        id: Date.now(),
        created_at: new Date().toISOString().split('T')[0]
      };
      setTrends([trend, ...trends]);
      toast.success('Trend added successfully');
    }

    resetModal();
  };

  const resetModal = () => {
    setShowModal(false);
    setEditingTrend(null);
    setNewTrend({
      trend_name: '',
      trend_description: '',
      industry: '',
      trend_type: 'format',
      effectiveness: 'medium',
      notes: '',
      examples: [''],
      status: 'active'
    });
  };

  const editTrend = (trend) => {
    setEditingTrend(trend);
    setNewTrend(trend);
    setShowModal(true);
  };

  const deleteTrend = (id) => {
    if (window.confirm('Are you sure you want to delete this trend?')) {
      setTrends(trends.filter(t => t.id !== id));
      toast.success('Trend deleted');
    }
  };

  const addExample = () => {
    setNewTrend(prev => ({
      ...prev,
      examples: [...prev.examples, '']
    }));
  };

  const updateExample = (index, value) => {
    const newExamples = [...newTrend.examples];
    newExamples[index] = value;
    setNewTrend(prev => ({ ...prev, examples: newExamples }));
  };

  const removeExample = (index) => {
    setNewTrend(prev => ({
      ...prev,
      examples: prev.examples.filter((_, i) => i !== index)
    }));
  };

  const industries = [
    'All', 'E-commerce', 'SaaS/Software', 'Health & Fitness', 'Education', 
    'Finance', 'Real Estate', 'Fashion', 'Food & Beverage', 'Travel', 'Entertainment'
  ];

  const trendTypes = [
    { value: 'format', label: 'Format' },
    { value: 'style', label: 'Style' },
    { value: 'content', label: 'Content' },
    { value: 'audio', label: 'Audio' },
    { value: 'visual', label: 'Visual' }
  ];

  const effectivenessLevels = [
    { value: 'high', label: 'High', color: 'bg-green-100 text-green-800' },
    { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'low', label: 'Low', color: 'bg-red-100 text-red-800' }
  ];

  const statusOptions = [
    { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800' },
    { value: 'declining', label: 'Declining', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'expired', label: 'Expired', color: 'bg-gray-100 text-gray-800' }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Trends Tracker</h1>
          <p className="text-gray-600">
            Manually track and manage current trends that are working in your industry
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Trend
        </button>
      </div>

      {/* Trends Grid */}
      <div className="grid gap-6">
        {trends.map((trend) => (
          <div key={trend.id} className="card hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <h3 className="text-xl font-semibold text-gray-900 mr-3">
                    {trend.trend_name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      effectivenessLevels.find(e => e.value === trend.effectiveness)?.color
                    }`}>
                      {effectivenessLevels.find(e => e.value === trend.effectiveness)?.label} Effectiveness
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      statusOptions.find(s => s.value === trend.status)?.color
                    }`}>
                      {statusOptions.find(s => s.value === trend.status)?.label}
                    </span>
                  </div>
                </div>
                
                <p className="text-gray-700 mb-3">{trend.trend_description}</p>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                  <div className="flex items-center">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    {trend.industry}
                  </div>
                  <div>
                    Type: <span className="font-medium capitalize">{trend.trend_type}</span>
                  </div>
                  <div>
                    Added: {new Date(trend.created_at).toLocaleDateString()}
                  </div>
                </div>

                {trend.notes && (
                  <p className="text-gray-600 text-sm mb-3">
                    <strong>Notes:</strong> {trend.notes}
                  </p>
                )}

                {trend.examples && trend.examples.length > 0 && trend.examples[0] && (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Examples:</h4>
                    <div className="flex flex-wrap gap-2">
                      {trend.examples.filter(ex => ex).map((example, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                        >
                          {example}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => editTrend(trend)}
                  className="p-2 text-gray-400 hover:text-gray-600"
                  title="Edit"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteTrend(trend.id)}
                  className="p-2 text-gray-400 hover:text-red-600"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {trends.length === 0 && (
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No trends tracked yet</h3>
          <p className="text-gray-600 mb-6">
            Start tracking trends that are working in your industry to inform your creative strategy
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Your First Trend
          </button>
        </div>
      )}

      {/* Add/Edit Trend Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {editingTrend ? 'Edit Trend' : 'Add New Trend'}
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Trend Name *
                  </label>
                  <input
                    type="text"
                    value={newTrend.trend_name}
                    onChange={(e) => setNewTrend(prev => ({ ...prev, trend_name: e.target.value }))}
                    className="input-field"
                    placeholder="e.g., Text-Heavy Hooks"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    value={newTrend.trend_description}
                    onChange={(e) => setNewTrend(prev => ({ ...prev, trend_description: e.target.value }))}
                    className="textarea-field"
                    rows={3}
                    placeholder="Describe what this trend is about..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Industry
                    </label>
                    <select
                      value={newTrend.industry}
                      onChange={(e) => setNewTrend(prev => ({ ...prev, industry: e.target.value }))}
                      className="input-field"
                    >
                      <option value="">Select industry...</option>
                      {industries.map(industry => (
                        <option key={industry} value={industry}>{industry}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type
                    </label>
                    <select
                      value={newTrend.trend_type}
                      onChange={(e) => setNewTrend(prev => ({ ...prev, trend_type: e.target.value }))}
                      className="input-field"
                    >
                      {trendTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Effectiveness
                    </label>
                    <select
                      value={newTrend.effectiveness}
                      onChange={(e) => setNewTrend(prev => ({ ...prev, effectiveness: e.target.value }))}
                      className="input-field"
                    >
                      {effectivenessLevels.map(level => (
                        <option key={level.value} value={level.value}>{level.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes
                  </label>
                  <textarea
                    value={newTrend.notes}
                    onChange={(e) => setNewTrend(prev => ({ ...prev, notes: e.target.value }))}
                    className="textarea-field"
                    rows={2}
                    placeholder="Additional notes about this trend..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Examples
                  </label>
                  <div className="space-y-2">
                    {newTrend.examples.map((example, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="text"
                          value={example}
                          onChange={(e) => updateExample(index, e.target.value)}
                          className="input-field flex-1"
                          placeholder="Example of this trend..."
                        />
                        {newTrend.examples.length > 1 && (
                          <button
                            onClick={() => removeExample(index)}
                            className="p-2 text-gray-400 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={addExample}
                    className="btn-secondary mt-2 text-sm"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Example
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    value={newTrend.status}
                    onChange={(e) => setNewTrend(prev => ({ ...prev, status: e.target.value }))}
                    className="input-field"
                  >
                    {statusOptions.map(status => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={resetModal}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTrend}
                  className="btn-primary"
                >
                  {editingTrend ? 'Update Trend' : 'Add Trend'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="card bg-blue-50 border-blue-200 mt-8">
        <h3 className="text-lg font-medium text-blue-900 mb-3">💡 How to Use the Trends Tracker</h3>
        <div className="text-blue-800 space-y-2 text-sm">
          <p>• <strong>Add trends you notice</strong> working in your industry or on social media</p>
          <p>• <strong>Update effectiveness</strong> as you test these trends in your own content</p>
          <p>• <strong>Mark trends as declining or expired</strong> when they stop working</p>
          <p>• <strong>Include specific examples</strong> to help remember how to implement the trend</p>
          <p>• The AI will reference these trends when generating creative briefs and scripts</p>
        </div>
      </div>
    </div>
  );
};

export default TrendsTracker;