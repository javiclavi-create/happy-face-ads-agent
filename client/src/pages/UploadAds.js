import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, CheckCircle, AlertCircle, FileImage, FileVideo } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const UploadAds = () => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    industry: '',
    performanceNotes: ''
  });

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    // Handle rejected files
    rejectedFiles.forEach(file => {
      toast.error(`${file.file.name} is not a valid image or video file`);
    });

    // Add accepted files
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending',
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }));

    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
      'video/*': ['.mp4', '.mov', '.avi', '.mkv']
    },
    maxSize: 100 * 1024 * 1024, // 100MB
    multiple: true
  });

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    if (!formData.industry) {
      toast.error('Please select an industry');
      return;
    }

    setUploading(true);

    try {
      const uploadPromises = files.map(async (fileObj) => {
        const formDataToSend = new FormData();
        formDataToSend.append('adFile', fileObj.file);
        formDataToSend.append('industry', formData.industry);
        formDataToSend.append('performanceNotes', formData.performanceNotes);

        try {
          const response = await api.post('/upload/ad', formDataToSend, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          // Update file status
          setFiles(prev => prev.map(f => 
            f.id === fileObj.id 
              ? { ...f, status: 'success', analysis: response.data.analysis }
              : f
          ));

          return response.data;
        } catch (error) {
          // Update file status
          setFiles(prev => prev.map(f => 
            f.id === fileObj.id 
              ? { ...f, status: 'error', error: error.response?.data?.error || 'Upload failed' }
              : f
          ));
          throw error;
        }
      });

      const results = await Promise.allSettled(uploadPromises);
      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      if (successful > 0) {
        toast.success(`Successfully uploaded and analyzed ${successful} file(s)`);
      }
      
      if (failed > 0) {
        toast.error(`Failed to upload ${failed} file(s)`);
      }

    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const industries = [
    'E-commerce',
    'SaaS/Software',
    'Health & Fitness',
    'Education',
    'Finance',
    'Real Estate',
    'Fashion',
    'Food & Beverage',
    'Travel',
    'Entertainment',
    'Other'
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Your Best Ads</h1>
        <p className="text-gray-600">
          Upload your best-performing ads so the AI can learn your unique style, humor, and creative patterns.
        </p>
      </div>

      {/* Form */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Industry *
            </label>
            <select
              value={formData.industry}
              onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
              className="input-field"
              required
            >
              <option value="">Select industry...</option>
              {industries.map(industry => (
                <option key={industry} value={industry}>{industry}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Performance Notes
          </label>
          <textarea
            value={formData.performanceNotes}
            onChange={(e) => setFormData(prev => ({ ...prev, performanceNotes: e.target.value }))}
            className="textarea-field"
            placeholder="Describe what made these ads successful (e.g., high CTR, good conversion rate, viral on TikTok...)"
            rows={4}
          />
        </div>

        {/* File Upload Area */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ad Files (Images & Videos)
          </label>
          <div
            {...getRootProps()}
            className={`dropzone ${isDragActive ? 'active' : ''}`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-600 mb-2">
              {isDragActive ? 'Drop files here' : 'Drag & drop your ad files here'}
            </p>
            <p className="text-sm text-gray-500 mb-4">
              or click to select files
            </p>
            <p className="text-xs text-gray-400">
              Supports: JPG, PNG, GIF, MP4, MOV, AVI (max 100MB per file)
            </p>
          </div>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Selected Files</h3>
            <div className="space-y-3">
              {files.map((fileObj) => (
                <div key={fileObj.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex-shrink-0 mr-3">
                    {fileObj.file.type.startsWith('image/') ? (
                      <FileImage className="w-6 h-6 text-blue-500" />
                    ) : (
                      <FileVideo className="w-6 h-6 text-purple-500" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {fileObj.file.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {(fileObj.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>

                  <div className="flex items-center ml-3">
                    {fileObj.status === 'pending' && (
                      <button
                        onClick={() => removeFile(fileObj.id)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    {fileObj.status === 'success' && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                    {fileObj.status === 'error' && (
                      <AlertCircle className="w-5 h-5 text-red-500" title={fileObj.error} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload Button */}
        <div className="flex justify-end">
          <button
            onClick={handleUpload}
            disabled={uploading || files.length === 0 || !formData.industry}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Uploading & Analyzing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload & Analyze ({files.length} files)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Help Section */}
      <div className="card bg-blue-50 border-blue-200">
        <h3 className="text-lg font-medium text-blue-900 mb-3">💡 Tips for Better Results</h3>
        <ul className="text-blue-800 space-y-2 text-sm">
          <li>• Upload your <strong>highest-performing ads</strong> to teach the AI what works</li>
          <li>• Include both <strong>images and videos</strong> for comprehensive style learning</li>
          <li>• Add <strong>performance notes</strong> to help the AI understand why they succeeded</li>
          <li>• Upload <strong>3-5 diverse examples</strong> to capture your style range</li>
          <li>• The AI will analyze visual style, messaging, humor, and creative patterns</li>
        </ul>
      </div>
    </div>
  );
};

export default UploadAds;