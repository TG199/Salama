'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

// Mock patient data (in real app, this would come from API)
const mockPatients = [
  { id: 1, name: 'Sarah Johnson', age: 34, gender: 'Female', lastVisit: '2024-01-15', phone: '+234-801-234-5678', address: '123 Hospital Road, Lagos' },
  { id: 2, name: 'Michael Chen', age: 45, gender: 'Male', lastVisit: '2024-01-14', phone: '+234-802-345-6789', address: '456 Medical Avenue, Abuja' },
  { id: 3, name: 'Amina Ibrahim', age: 28, gender: 'Female', lastVisit: '2024-01-12', phone: '+234-803-456-7890', address: '789 Health Street, Kano' },
  { id: 4, name: 'David Okafor', age: 52, gender: 'Male', lastVisit: '2024-01-10', phone: '+234-804-567-8901', address: '321 Clinic Lane, Port Harcourt' },
  { id: 5, name: 'Grace Adeyemi', age: 41, gender: 'Female', lastVisit: '2024-01-08', phone: '+234-805-678-9012', address: '654 Care Boulevard, Ibadan' },
];

// Initial mock medical files
const initialMockFiles: Record<number, any[]> = {
  1: [
    { id: 1, patientId: 1, filename: 'blood_test_2024.pdf', fileType: 'Lab Report', uploadedAt: '2024-01-15', size: '2.4 MB', fileData: null },
    { id: 2, patientId: 1, filename: 'chest_xray.jpg', fileType: 'X-Ray', uploadedAt: '2024-01-10', size: '5.1 MB', fileData: null },
  ],
  2: [
    { id: 3, patientId: 2, filename: 'brain_mri_scan.dcm', fileType: 'MRI Scan', uploadedAt: '2024-01-14', size: '45.2 MB', fileData: null },
  ],
  3: [
    { id: 4, patientId: 3, filename: 'ultrasound_report.pdf', fileType: 'Ultrasound', uploadedAt: '2024-01-12', size: '3.8 MB', fileData: null },
  ],
  4: [
    { id: 5, patientId: 4, filename: 'ecg_reading.pdf', fileType: 'ECG Report', uploadedAt: '2024-01-10', size: '1.5 MB', fileData: null },
  ],
  5: [],
};

export default function PatientDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = parseInt(params.id as string);
  
  const [patient, setPatient] = useState<any>(null);
  const [medicalFiles, setMedicalFiles] = useState<any[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    fileType: '',
    file: null as File | null,
  });
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
const [editForm, setEditForm] = useState({
  name: '',
  age: '',
  gender: '',
  phone: '',
  address: '',
});
const [editErrors, setEditErrors] = useState({
  name: '',
  age: '',
  gender: '',
  phone: '',
});
const [isUpdating, setIsUpdating] = useState(false);

  // Load patient and files
  useEffect(() => {
    // Get patients from localStorage
    let patientsData = mockPatients;
    if (typeof window !== 'undefined') {
      const savedPatients = localStorage.getItem('salama_patients');
      if (savedPatients) {
        patientsData = JSON.parse(savedPatients);
      }
    }

    // Find patient by ID
    const foundPatient = patientsData.find(p => p.id === patientId);
    
    if (!foundPatient) {
      router.push('/dashboard/patients');
      return;
    }

    setPatient(foundPatient);

    // Load medical files from localStorage
    if (typeof window !== 'undefined') {
      const savedFiles = localStorage.getItem('salama_medical_files');
      if (savedFiles) {
        const allFiles = JSON.parse(savedFiles);
        setMedicalFiles(allFiles.filter((f: any) => f.patientId === patientId));
      } else {
        // Initialize with mock data
        setMedicalFiles(initialMockFiles[patientId] || []);
      }
    }
  }, [patientId, router]);

  // File type options
  const fileTypes = [
    'Lab Report',
    'X-Ray',
    'MRI Scan',
    'CT Scan',
    'Ultrasound',
    'ECG Report',
    'Prescription',
    'Discharge Summary',
    'Other',
  ];

  // Get file type icon and color
  const getFileIcon = (fileType: string) => {
    const icons: Record<string, { icon: string; color: string }> = {
      'Lab Report': { icon: '🧪', color: 'bg-blue-100 text-blue-600' },
      'X-Ray': { icon: '🩻', color: 'bg-purple-100 text-purple-600' },
      'MRI Scan': { icon: '🧠', color: 'bg-pink-100 text-pink-600' },
      'CT Scan': { icon: '💿', color: 'bg-indigo-100 text-indigo-600' },
      'Ultrasound': { icon: '📊', color: 'bg-green-100 text-green-600' },
      'ECG Report': { icon: '❤️', color: 'bg-red-100 text-red-600' },
      'Prescription': { icon: '💊', color: 'bg-orange-100 text-orange-600' },
      'Discharge Summary': { icon: '📋', color: 'bg-teal-100 text-teal-600' },
      'Other': { icon: '📄', color: 'bg-gray-100 text-gray-600' },
    };
    return icons[fileType] || icons['Other'];
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  // Validate and set file
  const validateAndSetFile = (file: File) => {
    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File size must be less than 50MB');
      return;
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'application/dicom',
      'text/plain',
    ];

    if (!allowedTypes.includes(file.type) && !file.name.endsWith('.dcm')) {
      setUploadError('Invalid file type. Allowed: PDF, JPG, PNG, GIF, DICOM, TXT');
      return;
    }

    setUploadForm(prev => ({ ...prev, file }));
    setUploadError('');
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  // Handle file upload
  const handleUpload = async () => {
    if (!uploadForm.fileType) {
      setUploadError('Please select a file type');
      return;
    }

    if (!uploadForm.file) {
      setUploadError('Please select a file to upload');
      return;
    }

    setIsUploading(true);

    // Convert file to base64 for localStorage storage
    const reader = new FileReader();
    reader.onload = () => {
      const fileData = reader.result as string;

      // Create new file record
      const newFile = {
        id: Date.now(),
        patientId: patientId,
        filename: uploadForm.file!.name,
        fileType: uploadForm.fileType,
        uploadedAt: new Date().toISOString().split('T')[0],
        size: formatFileSize(uploadForm.file!.size),
        fileData: fileData, // Base64 encoded file data
        mimeType: uploadForm.file!.type,
      };

      // Get all files from localStorage
      let allFiles: any[] = [];
      if (typeof window !== 'undefined') {
        const savedFiles = localStorage.getItem('salama_medical_files');
        if (savedFiles) {
          allFiles = JSON.parse(savedFiles);
        } else {
          // Initialize with mock data for all patients
          allFiles = Object.values(initialMockFiles).flat();
        }
      }

      // Add new file
      allFiles.push(newFile);

      // Save to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('salama_medical_files', JSON.stringify(allFiles));
      }

      // Update state
      setMedicalFiles(allFiles.filter(f => f.patientId === patientId));

      // Reset form
      setUploadForm({ fileType: '', file: null });
      setIsUploading(false);
      setShowUploadModal(false);

      // Show success
      alert(`File "${newFile.filename}" uploaded successfully!`);
    };

    reader.onerror = () => {
      setUploadError('Error reading file. Please try again.');
      setIsUploading(false);
    };

    // Simulate upload delay
    setTimeout(() => {
      reader.readAsDataURL(uploadForm.file!);
    }, 1000);
  };

  // Handle file download
  const handleDownload = (file: any) => {
    if (!file.fileData) {
      alert('File data not available for download');
      return;
    }

    // Create a download link
    const link = document.createElement('a');
    link.href = file.fileData;
    link.download = file.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle file view
  const handleView = (file: any) => {
    if (!file.fileData) {
      alert('File data not available for viewing');
      return;
    }

    // Open in new tab
    const newWindow = window.open();
    if (newWindow) {
      if (file.mimeType.startsWith('image/')) {
        newWindow.document.write(`<img src="${file.fileData}" style="max-width: 100%; height: auto;" />`);
      } else if (file.mimeType === 'application/pdf') {
        newWindow.location.href = file.fileData;
      } else {
        newWindow.document.write(`<pre>${file.fileData}</pre>`);
      }
    }
  };

  // Close modal
  const handleCloseModal = () => {
    setShowUploadModal(false);
    setUploadForm({ fileType: '', file: null });
    setUploadError('');
    setIsDragging(false);
  };

  // Open edit modal and populate form
const handleOpenEditModal = () => {
  setEditForm({
    name: patient.name,
    age: patient.age.toString(),
    gender: patient.gender,
    phone: patient.phone,
    address: patient.address || '',
  });
  setShowEditModal(true);
};

// Handle edit form changes
const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
  const { name, value } = e.target;
  setEditForm(prev => ({ ...prev, [name]: value }));
  
  // Clear error when user starts typing
  if (editErrors[name as keyof typeof editErrors]) {
    setEditErrors(prev => ({ ...prev, [name]: '' }));
  }
};

// Validate edit form
const validateEditForm = () => {
  const newErrors = {
    name: '',
    age: '',
    gender: '',
    phone: '',
  };
  let isValid = true;

  // Name validation
  if (!editForm.name.trim()) {
    newErrors.name = 'Patient name is required';
    isValid = false;
  } else if (editForm.name.trim().length < 3) {
    newErrors.name = 'Name must be at least 3 characters';
    isValid = false;
  }

  // Age validation
  if (!editForm.age) {
    newErrors.age = 'Age is required';
    isValid = false;
  } else if (parseInt(editForm.age) < 0 || parseInt(editForm.age) > 150) {
    newErrors.age = 'Please enter a valid age (0-150)';
    isValid = false;
  }

  // Gender validation
  if (!editForm.gender) {
    newErrors.gender = 'Please select gender';
    isValid = false;
  }

  // Phone validation
  if (!editForm.phone.trim()) {
    newErrors.phone = 'Phone number is required';
    isValid = false;
  } else if (!/^\+?[\d\s-()]+$/.test(editForm.phone)) {
    newErrors.phone = 'Please enter a valid phone number';
    isValid = false;
  }

  setEditErrors(newErrors);
  return isValid;
};

// Handle patient update
const handleUpdatePatient = async () => {
  if (!validateEditForm()) {
    return;
  }

  setIsUpdating(true);

  // Simulate API call
  setTimeout(() => {
    // Get all patients from localStorage
    let allPatients: any[] = mockPatients;
    if (typeof window !== 'undefined') {
      const savedPatients = localStorage.getItem('salama_patients');
      if (savedPatients) {
        allPatients = JSON.parse(savedPatients);
      }
    }

    // Find and update the patient
    const updatedPatients = allPatients.map(p => {
      if (p.id === patientId) {
        return {
          ...p,
          name: editForm.name,
          age: parseInt(editForm.age),
          gender: editForm.gender,
          phone: editForm.phone,
          address: editForm.address,
        };
      }
      return p;
    });

    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('salama_patients', JSON.stringify(updatedPatients));
    }

    // Update local state
    setPatient({
      ...patient,
      name: editForm.name,
      age: parseInt(editForm.age),
      gender: editForm.gender,
      phone: editForm.phone,
      address: editForm.address,
    });

    setIsUpdating(false);
    setShowEditModal(false);
    alert('Patient information updated successfully!');
  }, 1000);
};

// Close edit modal
const handleCloseEditModal = () => {
  setShowEditModal(false);
  setEditErrors({
    name: '',
    age: '',
    gender: '',
    phone: '',
  });
  };

  if (!patient) {
    return (
      <div className="p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-hospital-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading patient details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Back Button */}
      <div className="mb-6">
        <Link 
          href="/dashboard/patients"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Patients
        </Link>
      </div>

      {/* Patient Info Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center">
            <div className="h-20 w-20 bg-hospital-blue-100 rounded-full flex items-center justify-center">
              <span className="text-hospital-blue-600 font-bold text-2xl">
                {patient.name.charAt(0)}
              </span>
            </div>
            <div className="ml-6">
              <h2 className="text-2xl font-bold text-gray-900">{patient.name}</h2>
              <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {patient.age} years old
                </span>
                <span>•</span>
                <span>{patient.gender}</span>
                <span>•</span>
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {patient.phone}
                </span>
              </div>
              {patient.address && (
                <div className="mt-2 text-sm text-gray-600">
                  <span className="flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {patient.address}
                  </span>
                </div>
              )}
              <div className="mt-2 text-sm text-gray-500">
                Last visit: {patient.lastVisit}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={handleOpenEditModal}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
              Edit Patient
            </button>
            <button 
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2 bg-hospital-blue-500 text-white rounded-lg hover:bg-hospital-blue-600 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload File
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Visits</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">24</p>
            </div>
            <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Medical Files</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{medicalFiles.length}</p>
            </div>
            <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Last Updated</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">Today</p>
            </div>
            <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Medical Records Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Medical Records</h3>
          <p className="text-sm text-gray-500 mt-1">Uploaded medical files and documents</p>
        </div>

        <div className="p-6">
          {medicalFiles.length === 0 ? (
            // Empty State
            <div className="text-center py-12">
              <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">No medical records</h3>
              <p className="mt-2 text-sm text-gray-500">Get started by uploading a medical file.</p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="mt-6 px-6 py-3 bg-hospital-blue-500 text-white rounded-lg hover:bg-hospital-blue-600 transition-colors font-medium"
              >
                Upload First File
              </button>
            </div>
          ) : (
            // Files List
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {medicalFiles.map((file) => {
                const { icon, color } = getFileIcon(file.fileType);
                return (
                  <div
                    key={file.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all hover:border-hospital-blue-300"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center text-2xl`}>
                        {icon}
                      </div>
                      <button className="text-gray-400 hover:text-gray-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                      </button>
                    </div>
                    
                    <h4 className="font-medium text-gray-900 mb-1 truncate" title={file.filename}>
                      {file.filename}
                    </h4>
                    <p className="text-sm text-gray-500 mb-2">{file.fileType}</p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{file.uploadedAt}</span>
                      <span>{file.size}</span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button 
                        onClick={() => handleView(file)}
                        className="flex-1 px-3 py-1.5 bg-hospital-blue-50 text-hospital-blue-600 rounded text-sm font-medium hover:bg-hospital-blue-100 transition-colors"
                      >
                        View
                      </button>
                      <button 
                        onClick={() => handleDownload(file)}
                        className="flex-1 px-3 py-1.5 border border-gray-300 text-gray-700 rounded text-sm font-medium hover:bg-gray-50 transition-colors"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={(e) => {
          if (e.target === e.currentTarget) handleCloseModal();
        }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Upload Medical File</h3>
                <p className="text-sm text-gray-500 mt-1">Upload patient medical records and documents</p>
              </div>
              <button 
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className="space-y-6">
                {/* File Type Selection */}
                <div>
                  <label htmlFor="fileType" className="block text-sm font-medium text-gray-700 mb-2">
                    File Type
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    id="fileType"
                    value={uploadForm.fileType}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, fileType: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all bg-white"
                  >
                    <option value="">Select File Type</option>
                    {fileTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                {/* File Upload Area */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload File
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
                      isDragging 
                        ? 'border-hospital-blue-500 bg-hospital-blue-50' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    
                    {uploadForm.file ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-900">{uploadForm.file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(uploadForm.file.size)}</p>
                        <button
                          type="button"
                          onClick={() => setUploadForm(prev => ({ ...prev, file: null }))}
                          className="text-sm text-red-600 hover:text-red-700 font-medium"
                        >
                          Remove file
                        </button>
                      </div>
                       ) : (
                      <>
                        <p className="text-gray-700 mb-2">
                          <span className="font-medium">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-gray-500 mb-4">
                          PDF, JPG, PNG, GIF, DICOM (max 50MB)
                        </p>
                        <input
                          type="file"
                          onChange={handleFileSelect}
                          accept=".pdf,.jpg,.jpeg,.png,.gif,.dcm,image/*,application/pdf"
                          className="hidden"
                          id="fileUpload"
                        />
                        <label
                          htmlFor="fileUpload"
                          className="inline-block px-6 py-3 bg-hospital-blue-500 text-white rounded-lg hover:bg-hospital-blue-600 transition-colors cursor-pointer font-medium"
                        >
                          Choose File
                        </label>
                      </>
                    )}
                  </div>
                </div>

                {/* Error Message */}
                {uploadError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                    <svg className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-red-800">{uploadError}</p>
                  </div>
                )}

                {/* File Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Supported File Types:</h4>
                  <ul className="text-xs text-gray-600 space-y-1">
                    <li>• <strong>Documents:</strong> PDF, TXT</li>
                    <li>• <strong>Images:</strong> JPG, JPEG, PNG, GIF</li>
                    <li>• <strong>Medical:</strong> DICOM (.dcm)</li>
                    <li>• <strong>Max Size:</strong> 50MB per file</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={isUploading}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={isUploading || !uploadForm.file || !uploadForm.fileType}
                className="px-6 py-2.5 bg-hospital-blue-500 text-white rounded-lg hover:bg-hospital-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload File
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        
      )}
      {/* Edit Patient Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={(e) => {
          if (e.target === e.currentTarget) handleCloseEditModal();
        }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Edit Patient Information</h3>
                <p className="text-sm text-gray-500 mt-1">Update patient details</p>
              </div>
              <button 
                onClick={handleCloseEditModal}
                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              <div className="space-y-6">
                {/* Personal Information */}
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div className="md:col-span-2">
                      <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name
                        <span className="text-red-500 ml-1">*</span>
                      </label>
                      <input
                        type="text"
                        id="edit-name"
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                        className={`w-full px-4 py-3 border ${
                          editErrors.name ? 'border-red-500' : 'border-gray-300'
                        } rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all`}
                        placeholder="John Doe"
                      />
                      {editErrors.name && (
                        <p className="mt-1 text-sm text-red-600">{editErrors.name}</p>
                      )}
                    </div>

                    {/* Age */}
                    <div>
                      <label htmlFor="edit-age" className="block text-sm font-medium text-gray-700 mb-1">
                        Age
                        <span className="text-red-500 ml-1">*</span>
                      </label>
                      <input
                        type="number"
                        id="edit-age"
                        name="age"
                        value={editForm.age}
                        onChange={handleEditChange}
                        min="0"
                        max="150"
                        className={`w-full px-4 py-3 border ${
                          editErrors.age ? 'border-red-500' : 'border-gray-300'
                        } rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all`}
                        placeholder="34"
                      />
                      {editErrors.age && (
                        <p className="mt-1 text-sm text-red-600">{editErrors.age}</p>
                      )}
                    </div>

                    {/* Gender */}
                    <div>
                      <label htmlFor="edit-gender" className="block text-sm font-medium text-gray-700 mb-1">
                        Gender
                        <span className="text-red-500 ml-1">*</span>
                      </label>
                      <select
                        id="edit-gender"
                        name="gender"
                        value={editForm.gender}
                        onChange={handleEditChange}
                        className={`w-full px-4 py-3 border ${
                          editErrors.gender ? 'border-red-500' : 'border-gray-300'
                        } rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all bg-white`}
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      {editErrors.gender && (
                        <p className="mt-1 text-sm text-red-600">{editErrors.gender}</p>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="md:col-span-2">
                      <label htmlFor="edit-phone" className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number
                        <span className="text-red-500 ml-1">*</span>
                      </label>
                      <input
                        type="tel"
                        id="edit-phone"
                        name="phone"
                        value={editForm.phone}
                        onChange={handleEditChange}
                        className={`w-full px-4 py-3 border ${
                          editErrors.phone ? 'border-red-500' : 'border-gray-300'
                        } rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all`}
                        placeholder="+234-801-234-5678"
                      />
                      {editErrors.phone && (
                        <p className="mt-1 text-sm text-red-600">{editErrors.phone}</p>
                      )}
                    </div>

                    {/* Address */}
                    <div className="md:col-span-2">
                      <label htmlFor="edit-address" className="block text-sm font-medium text-gray-700 mb-1">
                        Address <span className="text-gray-400 text-xs">(optional)</span>
                      </label>
                      <input
                        type="text"
                        id="edit-address"
                        name="address"
                        value={editForm.address}
                        onChange={handleEditChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-hospital-blue-500 focus:border-transparent transition-all"
                        placeholder="123 Hospital Road, Lagos"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={handleCloseEditModal}
                disabled={isUpdating}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdatePatient}
                disabled={isUpdating}
                className="px-6 py-2.5 bg-hospital-blue-500 text-white rounded-lg hover:bg-hospital-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center gap-2"
              >
                {isUpdating ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </>
                ) : (
                  'Update Patient'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}