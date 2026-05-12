/**
 * Data Models
 * Type definitions for the application data structures
 */

/**
 * Time Entry Model
 */
export class TimeEntry {
  constructor(data = {}) {
    this.id = data.id || '';
    this.date = data.date || '';
    this.projectId = data.projectId || '';
    this.activityId = data.activityId || '';
    this.hours = data.hours || 0;
    this.minutes = data.minutes || 0;
    this.description = data.description || '';
    this.userId = data.userId || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  /**
   * Get total minutes
   */
  getTotalMinutes() {
    return this.hours * 60 + this.minutes;
  }

  /**
   * Get formatted time string (HH:MM)
   */
  getFormattedTime() {
    const hours = String(this.hours).padStart(2, '0');
    const minutes = String(this.minutes).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  /**
   * Validate entry
   */
  validate() {
    const errors = [];

    if (!this.date) errors.push('Date is required');
    if (!this.projectId) errors.push('Project is required');
    if (!this.activityId) errors.push('Activity is required');
    if (this.hours < 0 || this.hours > 24) errors.push('Hours must be between 0 and 24');
    if (this.minutes < 0 || this.minutes > 59) errors.push('Minutes must be between 0 and 59');

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

/**
 * Absence Entry Model
 */
export class AbsenceEntry {
  constructor(data = {}) {
    this.id = data.id || '';
    this.date = data.date || '';
    this.type = data.type || 'vacation'; // vacation, sick, other
    this.hours = data.hours || 8;
    this.description = data.description || '';
    this.approverId = data.approverId || '';
    this.status = data.status || 'pending'; // pending, approved, rejected
    this.userId = data.userId || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  /**
   * Validate absence
   */
  validate() {
    const errors = [];

    if (!this.date) errors.push('Date is required');
    if (!this.type) errors.push('Type is required');
    if (this.hours <= 0 || this.hours > 24) errors.push('Hours must be between 0 and 24');
    if (!this.approverId) errors.push('Approver is required');

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

/**
 * Project Model
 */
export class Project {
  constructor(data = {}) {
    this.id = data.id || '';
    this.name = data.name || '';
    this.code = data.code || '';
    this.description = data.description || '';
    this.isActive = data.isActive !== false; // default true
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  /**
   * Get display name
   */
  getDisplayName() {
    return this.code ? `${this.code} - ${this.name}` : this.name;
  }
}

/**
 * Activity Model
 */
export class Activity {
  constructor(data = {}) {
    this.id = data.id || '';
    this.name = data.name || '';
    this.code = data.code || '';
    this.description = data.description || '';
    this.isActive = data.isActive !== false; // default true
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  /**
   * Get display name
   */
  getDisplayName() {
    return this.code ? `${this.code} - ${this.name}` : this.name;
  }
}

/**
 * Approver Model
 */
export class Approver {
  constructor(data = {}) {
    this.id = data.id || '';
    this.name = data.name || '';
    this.email = data.email || '';
    this.department = data.department || '';
    this.isActive = data.isActive !== false; // default true
    this.createdAt = data.createdAt || new Date().toISOString();
  }
}

/**
 * Holiday Model
 */
export class Holiday {
  constructor(data = {}) {
    this.date = data.date || '';
    this.name = data.name || '';
    this.details = data.details || '';
  }

  /**
   * Check if date matches this holiday
   */
  matchesDate(dateString) {
    return this.date === dateString;
  }

  /**
   * Get display name
   */
  getDisplayName() {
    return this.name || this.details || 'Holiday';
  }
}

/**
 * User Settings Model
 */
export class UserSettings {
  constructor(data = {}) {
    this.dailyTargetMinutes = data.dailyTargetMinutes || 480; // 8 hours
    this.weeklyTargetMinutes = data.weeklyTargetMinutes || 2400; // 40 hours
    this.theme = data.theme || 'dark';
    this.timezone = data.timezone || 'Europe/Berlin';
    this.requireRestComment = data.requireRestComment !== false; // default true
    this.notifications = data.notifications || {
      dailyReminder: true,
      weeklyReport: true,
      approvalRequests: true,
    };
  }
}

/**
 * Configuration Model
 */
export class Config {
  constructor(data = {}) {
    this.projects = data.projects || [];
    this.activities = data.activities || [];
    this.approvers = data.approvers || [];
    this.holidays = data.holidays || [];
    this.settings = data.settings || new UserSettings();
    this.version = data.version || '1.0.0';
    this.lastUpdated = data.lastUpdated || new Date().toISOString();
  }

  /**
   * Get project by ID
   */
  getProjectById(id) {
    return this.projects.find(p => p.id === id);
  }

  /**
   * Get activity by ID
   */
  getActivityById(id) {
    return this.activities.find(a => a.id === id);
  }

  /**
   * Get approver by ID
   */
  getApproverById(id) {
    return this.approvers.find(a => a.id === id);
  }

  /**
   * Check if date is a holiday
   */
  isHoliday(dateString) {
    return this.holidays.some(h => h.matchesDate(dateString));
  }

  /**
   * Get holiday for date
   */
  getHolidayForDate(dateString) {
    return this.holidays.find(h => h.matchesDate(dateString));
  }

  /**
   * Get active projects
   */
  getActiveProjects() {
    return this.projects.filter(p => p.isActive);
  }

  /**
   * Get active activities
   */
  getActiveActivities() {
    return this.activities.filter(a => a.isActive);
  }

  /**
   * Get active approvers
   */
  getActiveApprovers() {
    return this.approvers.filter(a => a.isActive);
  }
}

/**
 * API Response Model
 */
export class ApiResponse {
  constructor(data = {}) {
    this.success = data.success !== false; // default true
    this.data = data.data || null;
    this.error = data.error || null;
    this.message = data.message || '';
    this.timestamp = data.timestamp || new Date().toISOString();
  }

  /**
   * Create success response
   */
  static success(data, message = '') {
    return new ApiResponse({
      success: true,
      data,
      message,
    });
  }

  /**
   * Create error response
   */
  static error(error, message = '') {
    return new ApiResponse({
      success: false,
      data: null,
      error: error.message || error,
      message,
    });
  }
}