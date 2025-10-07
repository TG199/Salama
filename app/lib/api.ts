// lib/api.ts
// Complete API client for Salama EHR

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Types
interface SignupData {
  name: string;
  email: string;
  password: string;
  specialty: string;
  hospital: string;
  phone?: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface PatientData {
  name: string;
  age: number;
  gender: string;
  phone: string;
  address?: string;
  bloodType?: string;
  allergies?: string;
}

interface PatientUpdateData {
  name?: string;
  age?: number;
  gender?: string;
  phone?: string;
  address?: string;
}

class ApiClient {
  private baseURL: string;

  constructor() {
    this.baseURL = API_URL;
  }

  // Generic request handler
  private async request(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> {
    const token = this.getToken();

    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config);

      // Handle 401 - Token expired
      if (response.status === 401) {
        this.clearAuth();
        window.location.href = '/login';
        throw new Error('Session expired. Please login again.');
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Request failed' }));
        throw new Error(error.detail || error.message || 'API request failed');
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return null;
      }

      return response.json();
    } catch (error: any) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Token management
  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('access_token');
    }
    return null;
  }

  private setToken(accessToken: string, refreshToken: string): void {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
  }

  private clearAuth(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  // ==================== Authentication ====================

  async signup(data: SignupData) {
    const response = await this.request('/api/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Store tokens and user
    this.setToken(response.access_token, response.refresh_token);
    localStorage.setItem('user', JSON.stringify(response.user));

    return response;
  }

  async login(data: LoginData) {
    const response = await this.request('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Store tokens and user
    this.setToken(response.access_token, response.refresh_token);
    localStorage.setItem('user', JSON.stringify(response.user));

    return response;
  }

  async getMe() {
    return this.request('/api/v1/auth/me');
  }

  async logout() {
    try {
      await this.request('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      this.clearAuth();
    }
  }

  async refreshToken() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.request('/api/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    localStorage.setItem('access_token', response.access_token);
    return response;
  }

  // ==================== Patients ====================

  async getPatients(search?: string) {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/api/v1/patients${params}`);
  }

  async createPatient(data: PatientData) {
    return this.request('/api/v1/patients', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        age: data.age,
        gender: data.gender,
        phone: data.phone,
        address: data.address,
        blood_type: data.bloodType,
        allergies: data.allergies,
      }),
    });
  }

  async getPatient(id: number) {
    return this.request(`/api/v1/patients/${id}`);
  }

  async updatePatient(id: number, data: PatientUpdateData) {
    return this.request(`/api/v1/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePatient(id: number) {
    return this.request(`/api/v1/patients/${id}`, {
      method: 'DELETE',
    });
  }

  // ==================== Medical Files ====================

  async uploadFile(patientId: number, file: File, fileType: string) {
    const token = this.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('file_type', fileType);

    const response = await fetch(
      `${this.baseURL}/api/v1/patients/${patientId}/files`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(error.detail || 'File upload failed');
    }

    return response.json();
  }

  async getPatientFiles(patientId: number) {
    return this.request(`/api/v1/patients/${patientId}/files`);
  }

  async downloadFile(fileId: string, filename: string) {
    const token = this.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(
      `${this.baseURL}/api/v1/files/${fileId}/download`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('File download failed');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async viewFile(fileId: string): Promise<string> {
    const token = this.getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(
      `${this.baseURL}/api/v1/files/${fileId}/view`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('File view failed');
    }

    const blob = await response.blob();
    return window.URL.createObjectURL(blob);
  }

  async deleteFile(fileId: string) {
    return this.request(`/api/v1/files/${fileId}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();
