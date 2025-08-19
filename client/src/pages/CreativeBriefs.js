import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  FileText, 
  Play, 
  Edit, 
  Trash2, 
  Download,
  Clock,
  Target,
  Lightbulb,
  ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const CreativeBriefs = () => {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBrief, setSelectedBrief] = useState(null);
  const [creating, setCreating] = useState(false);

  const [newBrief, setNewBrief] = useState({
    title: '',
    industry: '',
    targetAudience: '',
    keyMessage: '',
    tone: '',
    briefDescription: '',
    includeTrends: true
  });

  useEffect(() => {
    fetchBriefs();
  }, []);

  const fetchBriefs = async () => {
    try {
      const response = await api.get('/creative/briefs');
      setBriefs(response.data);
    } catch (error) {
      console.error('Error fetching briefs:', error);
      toast.error('Failed to load creative briefs');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBrief = async () => {
    if (!newBrief.title || !newBrief.industry || !newBrief.targetAudience) {
      toast.error('Please fill in all required fields');
      return;
    }

    setCreating(true);
    try {
      const response = await api.post('/creative/brief', newBrief);
      
      if (response.data.success) {
        toast.success('Creative brief generated successfully!');
        setBriefs(prev => [response.data.brief, ...prev]);
        setShowCreateModal(false);
        setNewBrief({
          title: '',
          industry: '',
          targetAudience: '',
          keyMessage: '',
          tone: '',
          briefDescription: '',
          includeTrends: true
        });
      }
    } catch (error) {
      console.error('Error creating brief:', error);
      toast.error('Failed to generate creative brief');
    } finally {
      setCreating(false);
    }
  };

  const generateScript = async (briefId) => {
    try {
      const response = await api.post(`/creative/brief/${briefId}/script`);
      if (response.data.success) {
        toast.success('Script generated successfully!');
        fetchBriefs(); // Refresh to get updated brief
      }
    } catch (error) {
      console.error('Error generating script:', error);
      toast.error('Failed to generate script');
    }
  };

  const generateEditingNotes = async (briefId) => {
    try {
      const response = await api.post(`/creative/brief/${briefId}/editing-notes`);
      if (response.data.success) {
        toast.success('Editing notes generated successfully!');
        fetchBriefs(); // Refresh to get updated brief
      }
    } catch (error) {
      console.error('Error generating editing notes:', error);
      toast.error('Failed to generate editing notes');
    }
  };

  const deleteBrief = async (briefId) => {
    if (!window.confirm('Are you sure you want to delete this creative brief?')) {
      return;
    }

    try {
      await api.delete(`/creative/briefs/${briefId}`);
      setBriefs(prev => prev.filter(brief => brief.id !== briefId));
      toast.success('Creative brief deleted');
    } catch (error) {
      console.error('Error deleting brief:', error);
      toast.error('Failed to delete creative brief');
    }
  };

  const industries = [
    'E-commerce', 'SaaS/Software', 'Health & Fitness', 'Education', 
    'Finance', 'Real Estate', 'Fashion', 'Food & Beverage', 
    'Travel', 'Entertainment', 'Other'
  ];

  const tones = [
    'Professional', 'Casual', 'Playful', 'Authoritative', 'Empathetic',
    'Bold', 'Humorous', 'Inspirational', 'Educational', 'Conversational'
  ];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-8"></div>
          <div className="grid gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="card">
                <div className="h-20 bg-gray-300 rounded"></div>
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
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Creative Briefs</h1>
          <p className="text-gray-600">
            Generate AI-powered creative briefs that match your unique style and humor
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Brief
        </button>
      </div>

      {/* Briefs Grid */}
      {briefs.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No creative briefs yet</h3>
          <p className="text-gray-600 mb-6">
            Create your first creative brief to get started with AI-powered content generation
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Brief
          </button>
        </div>
      ) : (
        <div className="grid gap-6">
          {briefs.map((brief) => (
            <div key={brief.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <h3 className="text-xl font-semibold text-gray-900 mr-3">
                      {brief.title}
                    </h3>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      brief.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                      brief.status === 'approved' ? 'bg-green-100 text-green-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {brief.status}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center">
                      <Target className="w-4 h-4 mr-1" />
                      {brief.industry}
                    </div>
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {new Date(brief.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <p className="text-gray-600 text-sm mb-4">
                    <strong>Target:</strong> {brief.target_audience}
                  </p>
                  
                  {brief.key_message && (
                    <p className="text-gray-600 text-sm">
                      <strong>Key Message:</strong> {brief.key_message}
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setSelectedBrief(brief)}
                    className="p-2 text-gray-400 hover:text-gray-600"
                    title="View Details"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => deleteBrief(brief.id)}
                    className="p-2 text-gray-400 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {!brief.script_content && (
                  <button
                    onClick={() => generateScript(brief.id)}
                    className="btn-secondary text-sm flex items-center"
                  >
                    <Play className="w-4 h-4 mr-1" />
                    Generate Script
                  </button>
                )}
                
                {!brief.editing_notes && (
                  <button
                    onClick={() => generateEditingNotes(brief.id)}
                    className="btn-secondary text-sm flex items-center"
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Generate Editing Notes
                  </button>
                )}

                {brief.script_content && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <Play className="w-3 h-3 mr-1" />
                    Script Ready
                  </span>
                )}

                {brief.editing_notes && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    <Edit className="w-3 h-3 mr-1" />
                    Notes Ready
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Brief Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Create New Creative Brief</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    value={newBrief.title}
                    onChange={(e) => setNewBrief(prev => ({ ...prev, title: e.target.value }))}
                    className="input-field"
                    placeholder="e.g., Summer Sale Campaign"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Industry *
                    </label>
                    <select
                      value={newBrief.industry}
                      onChange={(e) => setNewBrief(prev => ({ ...prev, industry: e.target.value }))}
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
                      Tone
                    </label>
                    <select
                      value={newBrief.tone}
                      onChange={(e) => setNewBrief(prev => ({ ...prev, tone: e.target.value }))}
                      className="input-field"
                    >
                      <option value="">Select tone...</option>
                      {tones.map(tone => (
                        <option key={tone} value={tone}>{tone}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Target Audience *
                  </label>
                  <input
                    type="text"
                    value={newBrief.targetAudience}
                    onChange={(e) => setNewBrief(prev => ({ ...prev, targetAudience: e.target.value }))}
                    className="input-field"
                    placeholder="e.g., Women 25-35, interested in fitness"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Key Message
                  </label>
                  <input
                    type="text"
                    value={newBrief.keyMessage}
                    onChange={(e) => setNewBrief(prev => ({ ...prev, keyMessage: e.target.value }))}
                    className="input-field"
                    placeholder="Main message you want to communicate"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brief Description
                  </label>
                  <textarea
                    value={newBrief.briefDescription}
                    onChange={(e) => setNewBrief(prev => ({ ...prev, briefDescription: e.target.value }))}
                    className="textarea-field"
                    rows={4}
                    placeholder="Describe the campaign goals, context, or specific requirements..."
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="includeTrends"
                    checked={newBrief.includeTrends}
                    onChange={(e) => setNewBrief(prev => ({ ...prev, includeTrends: e.target.checked }))}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="includeTrends" className="ml-2 block text-sm text-gray-900">
                    Include current trends in the brief
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateBrief}
                  disabled={creating}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {creating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="w-4 h-4 mr-2" />
                      Generate Brief
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Brief Detail Modal */}
      {selectedBrief && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-bold text-gray-900">{selectedBrief.title}</h2>
                <button
                  onClick={() => setSelectedBrief(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                <div className="prose max-w-none">
                  <h3>Creative Brief</h3>
                  <div className="whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">
                    {selectedBrief.brief_content}
                  </div>
                </div>

                {selectedBrief.script_content && (
                  <div className="prose max-w-none">
                    <h3>Script</h3>
                    <div className="whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">
                      {selectedBrief.script_content}
                    </div>
                  </div>
                )}

                {selectedBrief.editing_notes && (
                  <div className="prose max-w-none">
                    <h3>Editing Notes</h3>
                    <div className="whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">
                      {selectedBrief.editing_notes}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreativeBriefs;