import { Injectable } from '@angular/core';

const en = {
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "create": "Create",
    "search": "Search",
    "close": "Close",
    "confirm": "Confirm",
    "loading": "Loading...",
    "error": "Error",
    "success": "Success",
    "yes": "Yes",
    "no": "No",
    "ok": "OK",
    "back": "Back",
    "next": "Next",
    "previous": "Previous"
  },
  "navbar": {
    "notifications": "Notifications",
    "settings": "Settings",
    "profile": "Profile",
    "logout": "Logout",
    "search": "Search boards..."
  },
  "board": {
    "title": "Board",
    "boards": "Boards",
    "createBoard": "Create Board",
    "editBoard": "Edit Board",
    "deleteBoard": "Delete Board",
    "boardName": "Board Name",
    "boardDescription": "Description",
    "selectTemplate": "Select Template",
    "startFromScratch": "Start from Scratch",
    "columns": "Columns",
    "addColumn": "Add Column",
    "columnName": "Column Name",
    "backlog": "Backlog",
    "myProjects": "My Projects",
    "sharedBoards": "Shared Boards"
  },
  "task": {
    "title": "Task",
    "tasks": "Tasks",
    "createTask": "Create Task",
    "editTask": "Edit Task",
    "deleteTask": "Delete Task",
    "taskTitle": "Task Title",
    "description": "Description",
    "priority": "Priority",
    "assignee": "Assignee",
    "reporter": "Reporter",
    "dueDate": "Due Date",
    "startDate": "Start Date",
    "labels": "Labels",
    "comments": "Comments",
    "addComment": "Add Comment",
    "storyPoints": "Story Points",
    "timeEstimate": "Time Estimate",
    "timeSpent": "Time Spent",
    "issueType": "Issue Type",
    "task": "Task",
    "bug": "Bug",
    "story": "Story",
    "epic": "Epic"
  },
  "column": {
    "todo": "To Do",
    "inProgress": "In Progress",
    "review": "Review",
    "done": "Done",
    "wipLimit": "WIP Limit",
    "addTask": "Add Task",
    "moveToColumn": "Move to Column"
  },
  "priority": {
    "low": "Low",
    "medium": "Medium",
    "high": "High",
    "critical": "Critical"
  },
  "bulkActions": {
    "selectAll": "Select All",
    "clearSelection": "Clear Selection",
    "selectedCount": "{{count}} selected",
    "bulkMove": "Move Selected",
    "bulkAssign": "Assign Selected",
    "bulkAddLabel": "Add Label",
    "bulkRemoveLabel": "Remove Label",
    "bulkDelete": "Delete Selected",
    "confirmBulkDelete": "Are you sure you want to delete {{count}} tasks?",
    "selectColumn": "Select Column",
    "selectUser": "Select User",
    "selectLabel": "Select Label"
  },
  "template": {
    "scrumBoard": "Scrum Board",
    "kanbanBoard": "Kanban Board",
    "bugTracker": "Bug Tracker",
    "personalTasks": "Personal Tasks",
    "taskManagement": "Task Management",
    "templates": "Templates",
    "useTemplate": "Use Template"
  },
  "customFields": {
    "customFields": "Custom Fields",
    "addField": "Add Custom Field",
    "fieldName": "Field Name",
    "fieldType": "Field Type",
    "text": "Text",
    "number": "Number",
    "date": "Date",
    "select": "Select",
    "multiselect": "Multi-Select",
    "options": "Options",
    "required": "Required"
  },
  "share": {
    "share": "Share",
    "shareBoard": "Share Board",
    "copyLink": "Copy Link",
    "shareLink": "Share Link",
    "anyoneWithLink": "Anyone with link can view",
    "requestAccess": "Request Access",
    "guestAccess": "Guest Access",
    "manageAccess": "Manage Access"
  },
  "filter": {
    "filter": "Filter",
    "all": "All",
    "overdue": "Overdue",
    "today": "Today",
    "thisWeek": "This Week",
    "noDate": "No Date",
    "clearFilters": "Clear Filters",
    "activeFilters": "Active Filters"
  },
  "dateFormat": {
    "short": "MM/DD/YYYY",
    "long": "MMMM DD, YYYY",
    "time": "HH:mm",
    "dateTime": "MM/DD/YYYY HH:mm"
  }
};

const vi = {
  "common": {
    "save": "Lưu",
    "cancel": "Hủy bỏ",
    "delete": "Xóa",
    "edit": "Sửa",
    "create": "Tạo",
    "search": "Tìm kiếm",
    "close": "Đóng",
    "confirm": "Xác nhận",
    "loading": "Đang tải...",
    "error": "Lỗi",
    "success": "Thành công",
    "yes": "Có",
    "no": "Không",
    "ok": "OK",
    "back": "Quay lại",
    "next": "Tiếp theo",
    "previous": "Trước đó"
  },
  "navbar": {
    "notifications": "Thông báo",
    "settings": "Cài đặt",
    "profile": "Hồ sơ",
    "logout": "Đăng xuất",
    "search": "Tìm kiếm board..."
  },
  "board": {
    "title": "Board",
    "boards": "Danh sách Board",
    "createBoard": "Tạo Board",
    "editBoard": "Sửa Board",
    "deleteBoard": "Xóa Board",
    "boardName": "Tên Board",
    "boardDescription": "Mô tả",
    "selectTemplate": "Chọn Mẫu",
    "startFromScratch": "Bắt đầu từ đầu",
    "columns": "Cột",
    "addColumn": "Thêm Cột",
    "columnName": "Tên cột",
    "backlog": "Backlog",
    "myProjects": "Dự án của tôi",
    "sharedBoards": "Board đã chia sẻ"
  },
  "task": {
    "title": "Task",
    "tasks": "Tasks",
    "createTask": "Tạo Task",
    "editTask": "Sửa Task",
    "deleteTask": "Xóa Task",
    "taskTitle": "Tiêu đề Task",
    "description": "Mô tả",
    "priority": "Độ ưu tiên",
    "assignee": "Người thực hiện",
    "reporter": "Người tạo",
    "dueDate": "Ngày hết hạn",
    "startDate": "Ngày bắt đầu",
    "labels": "Nhãn",
    "comments": "Bình luận",
    "addComment": "Thêm bình luận",
    "storyPoints": "Điểm story",
    "timeEstimate": "Ước tính thời gian",
    "timeSpent": "Thời gian đã làm",
    "issueType": "Loại Issue",
    "task": "Task",
    "bug": "Bug",
    "story": "Story",
    "epic": "Epic"
  },
  "column": {
    "todo": "To Do",
    "inProgress": "Đang làm",
    "review": "Review",
    "done": "Hoàn thành",
    "wipLimit": "Giới hạn WIP",
    "addTask": "Thêm Task",
    "moveToColumn": "Chuyển sang cột"
  },
  "priority": {
    "low": "Thấp",
    "medium": "Trung bình",
    "high": "Cao",
    "critical": "Nghiêm trọng"
  },
  "bulkActions": {
    "selectAll": "Chọn tất cả",
    "clearSelection": "Bỏ chọn",
    "selectedCount": "{{count}} đã chọn",
    "bulkMove": "Di chuyển đã chọn",
    "bulkAssign": "Giao đã chọn",
    "bulkAddLabel": "Thêm nhãn",
    "bulkRemoveLabel": "Xóa nhãn",
    "bulkDelete": "Xóa đã chọn",
    "confirmBulkDelete": "Bạn có chắc muốn xóa {{count}} tasks không?",
    "selectColumn": "Chọn cột",
    "selectUser": "Chọn người dùng",
    "selectLabel": "Chọn nhãn"
  },
  "template": {
    "scrumBoard": "Scrum Board",
    "kanbanBoard": "Kanban Board",
    "bugTracker": "Bug Tracker",
    "personalTasks": "Công việc cá nhân",
    "taskManagement": "Quản lý Task",
    "templates": "Mẫu",
    "useTemplate": "Sử dụng mẫu"
  },
  "customFields": {
    "customFields": "Trường tùy chỉnh",
    "addField": "Thêm trường",
    "fieldName": "Tên trường",
    "fieldType": "Loại trường",
    "text": "Văn bản",
    "number": "Số",
    "date": "Ngày",
    "select": "Chọn",
    "multiselect": "Chọn nhiều",
    "options": "Tùy chọn",
    "required": "Bắt buộc"
  },
  "share": {
    "share": "Chia sẻ",
    "shareBoard": "Chia sẻ Board",
    "copyLink": "Sao chép liên kết",
    "shareLink": "Liên kết chia sẻ",
    "anyoneWithLink": "Ai có liên kết đều có thể xem",
    "requestAccess": "Yêu cầu quyền truy cập",
    "guestAccess": "Truy cập khách",
    "manageAccess": "Quản lý quyền truy cập"
  },
  "filter": {
    "filter": "Lọc",
    "all": "Tất cả",
    "overdue": "Quá hạn",
    "today": "Hôm nay",
    "thisWeek": "Tuần này",
    "noDate": "Không ngày",
    "clearFilters": "Xóa lọc",
    "activeFilters": "Bộ lọc đang dùng"
  },
  "dateFormat": {
    "short": "DD/MM/YYYY",
    "long": "DD MMMM, YYYY",
    "time": "HH:mm",
    "dateTime": "DD/MM/YYYY HH:mm"
  }
};

export type Language = 'en' | 'vi';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  private currentLanguage: Language = 'en';
  private readonly STORAGE_KEY = 'taskflow_language';

  private translations: Record<Language, any> = {
    'en': en,
    'vi': vi,
  };

  constructor() {
    this.loadSavedLanguage();
  }

  private loadSavedLanguage(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved && (saved === 'en' || saved === 'vi')) {
        this.currentLanguage = saved as Language;
      }
    } catch (e) {
      console.warn('Could not load saved language preference');
    }
  }

  get(key: string, params?: Record<string, string | number>): string {
    const keys = key.split('.');
    let value: any = this.translations[this.currentLanguage];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return key;
      }
    }

    if (typeof value !== 'string') {
      return key;
    }

    if (params) {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        value = value.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(paramValue));
      });
    }

    return value;
  }

  setLanguage(lang: Language): void {
    this.currentLanguage = lang;
    try {
      localStorage.setItem(this.STORAGE_KEY, lang);
    } catch (e) {
      console.warn('Could not save language preference');
    }
  }

  getCurrentLanguage(): Language {
    return this.currentLanguage;
  }

  getAvailableLanguages(): { code: Language; name: string }[] {
    return [
      { code: 'en', name: 'English' },
      { code: 'vi', name: 'Tiếng Việt' },
    ];
  }

  formatDate(date: Date, format?: 'short' | 'long' | 'dateTime' | 'time'): string {
    const formatKey = format || 'short';
    const formatStr = this.get(`dateFormat.${formatKey}`);

    const day = ('0' + date.getDate()).slice(-2);
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();
    const hours = ('0' + date.getHours()).slice(-2);
    const minutes = ('0' + date.getMinutes()).slice(-2);

    let result = formatStr;
    result = result.replace('DD', day);
    result = result.replace('MM', month);
    result = result.replace('YYYY', String(year));
    result = result.replace('HH', hours);
    result = result.replace('mm', minutes);

    return result;
  }

  formatRelativeTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) {
      return this.currentLanguage === 'vi' ? 'Vừa xong' : 'Just now';
    }
    if (minutes < 60) {
      return this.currentLanguage === 'vi'
        ? `${minutes} phút trước`
        : `${minutes} minutes ago`;
    }
    if (hours < 24) {
      return this.currentLanguage === 'vi'
        ? `${hours} giờ trước`
        : `${hours} hours ago`;
    }
    if (days < 7) {
      return this.currentLanguage === 'vi'
        ? `${days} ngày trước`
        : `${days} days ago`;
    }

    return this.formatDate(date, 'short');
  }
}
