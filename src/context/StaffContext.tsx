import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Staff, KeycloakConfig, StaffActivityLog, KeycloakRole } from '../types/staff';
import { initialStaffs, initialKeycloakConfig, initialStaffLogs } from '../mock/initialStaffData';

interface StaffContextType {
  staffs: Staff[];
  keycloakConfig: KeycloakConfig;
  activityLogs: StaffActivityLog[];
  addStaff: (
    staffData: Omit<Staff, 'id' | 'createdAt' | 'keycloakRealm' | 'fullName'>,
    password?: string,
    sendEmailRequiredAction?: boolean
  ) => Staff;
  updateStaff: (id: string, staffData: Partial<Staff>) => void;
  deleteStaff: (id: string) => void;
  toggleStaffStatus: (id: string) => void;
  updateStaffRole: (id: string, newRole: KeycloakRole) => void;
  resetPassword: (
    id: string,
    newPassword?: string,
    sendEmailAction?: boolean
  ) => { success: boolean; message: string };
  updateKeycloakConfig: (config: Partial<KeycloakConfig>) => void;
  syncKeycloakUsers: () => Promise<boolean>;
  resetToDefaultData: () => void;
}

const STAFF_STORAGE_KEY = 'restaurant_staffs_data_v1';
const KEYCLOAK_CONFIG_STORAGE_KEY = 'restaurant_keycloak_config_v1';
const STAFF_LOGS_STORAGE_KEY = 'restaurant_staff_logs_v1';

const StaffContext = createContext<StaffContextType | undefined>(undefined);

// Generate UUID for simulated Keycloak user creation
function generateUUID() {
  return 'f' + Math.random().toString(36).substring(2, 9) + '-' +
    Math.random().toString(36).substring(2, 6) + '-4' +
    Math.random().toString(36).substring(2, 5) + '-a' +
    Math.random().toString(36).substring(2, 5) + '-' +
    Math.random().toString(36).substring(2, 12);
}

export const StaffProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staffs, setStaffs] = useState<Staff[]>(() => {
    const saved = localStorage.getItem(STAFF_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved staff data', e);
      }
    }
    return initialStaffs;
  });

  const [keycloakConfig, setKeycloakConfig] = useState<KeycloakConfig>(() => {
    const saved = localStorage.getItem(KEYCLOAK_CONFIG_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse Keycloak config', e);
      }
    }
    return initialKeycloakConfig;
  });

  const [activityLogs, setActivityLogs] = useState<StaffActivityLog[]>(() => {
    const saved = localStorage.getItem(STAFF_LOGS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse staff logs', e);
      }
    }
    return initialStaffLogs;
  });

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffs));
  }, [staffs]);

  useEffect(() => {
    localStorage.setItem(KEYCLOAK_CONFIG_STORAGE_KEY, JSON.stringify(keycloakConfig));
  }, [keycloakConfig]);

  useEffect(() => {
    localStorage.setItem(STAFF_LOGS_STORAGE_KEY, JSON.stringify(activityLogs));
  }, [activityLogs]);

  const addLog = (staffId: string, staffName: string, action: string, details: string, status: 'SUCCESS' | 'WARNING' | 'FAILED' = 'SUCCESS') => {
    const newLog: StaffActivityLog = {
      id: `log-${Date.now()}`,
      staffId,
      staffName,
      action,
      details,
      ipAddress: '118.69.182.10',
      createdAt: new Date().toISOString(),
      status,
    };
    setActivityLogs((prev) => [newLog, ...prev.slice(0, 49)]);
  };

  // Add new staff (Keycloak User creation API simulation)
  const addStaff = (
    staffData: Omit<Staff, 'id' | 'createdAt' | 'keycloakRealm' | 'fullName'>,
    password?: string,
    sendEmailRequiredAction = false
  ): Staff => {
    const newId = generateUUID();
    const fullName = `${staffData.lastName} ${staffData.firstName}`.trim();
    const nowIso = new Date().toISOString();

    const newStaff: Staff = {
      ...staffData,
      id: newId,
      fullName,
      createdAt: nowIso,
      keycloakRealm: keycloakConfig.realm,
      lastLogin: 'Chưa từng đăng nhập',
      additionalRoles: staffData.additionalRoles || ['offline_access'],
    };

    setStaffs((prev) => [newStaff, ...prev]);

    let logDetail = `Tạo mới Keycloak User [${staffData.username}] với Role [${staffData.role}]`;
    if (password) {
      logDetail += ' + Cài đặt mật khẩu ban đầu';
    }
    if (sendEmailRequiredAction) {
      logDetail += ' + Đã gửi email kích hoạt UPDATE_PASSWORD';
    }

    addLog(newId, `${fullName} (${staffData.role})`, 'Keycloak User Created', logDetail, 'SUCCESS');

    return newStaff;
  };

  // Update existing staff profile
  const updateStaff = (id: string, staffData: Partial<Staff>) => {
    let updatedStaffName = '';
    setStaffs((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const newFirstName = staffData.firstName !== undefined ? staffData.firstName : s.firstName;
          const newLastName = staffData.lastName !== undefined ? staffData.lastName : s.lastName;
          const newFullName = `${newLastName} ${newFirstName}`.trim();
          updatedStaffName = newFullName;
          return {
            ...s,
            ...staffData,
            fullName: newFullName,
          };
        }
        return s;
      })
    );

    addLog(id, updatedStaffName || 'Nhân viên', 'Profile Updated', 'Cập nhật thông tin nhân sự trên hệ thống', 'SUCCESS');
  };

  // Delete staff / Keycloak User
  const deleteStaff = (id: string) => {
    const target = staffs.find((s) => s.id === id);
    if (target) {
      setStaffs((prev) => prev.filter((s) => s.id !== id));
      addLog(id, target.fullName, 'Keycloak User Deleted', `Xóa vĩnh viễn user ${target.username} khỏi Keycloak Realm ${keycloakConfig.realm}`, 'WARNING');
    }
  };

  // Toggle Enabled/Disabled Keycloak user status
  const toggleStaffStatus = (id: string) => {
    let targetName = '';
    let newStatus = false;
    let username = '';

    setStaffs((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          targetName = s.fullName;
          newStatus = !s.enabled;
          username = s.username;
          return { ...s, enabled: newStatus };
        }
        return s;
      })
    );

    addLog(
      id,
      targetName || username,
      newStatus ? 'Keycloak User Enabled' : 'Keycloak User Disabled',
      `Thay đổi trạng thái tài khoản ${username} sang ${newStatus ? 'HOẠT ĐỘNG (enabled: true)' : 'KHÓA TÀI KHOẢN (enabled: false)'}`,
      newStatus ? 'SUCCESS' : 'WARNING'
    );
  };

  // Change staff Keycloak Role (ADMIN, KITCHEN, WAITER)
  const updateStaffRole = (id: string, newRole: KeycloakRole) => {
    let targetName = '';
    let oldRole = '';

    setStaffs((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          targetName = s.fullName;
          oldRole = s.role;
          return { ...s, role: newRole };
        }
        return s;
      })
    );

    addLog(
      id,
      targetName,
      'Keycloak Role Mapped',
      `Chuyển đổi Client Role Keycloak từ [${oldRole}] sang [${newRole}]`,
      'SUCCESS'
    );
  };

  // Reset password or trigger Keycloak UPDATE_PASSWORD email
  const resetPassword = (
    id: string,
    newPassword?: string,
    sendEmailAction = false
  ): { success: boolean; message: string } => {
    const target = staffs.find((s) => s.id === id);
    if (!target) {
      return { success: false, message: 'Không tìm thấy thông tin nhân viên' };
    }

    if (sendEmailAction) {
      addLog(
        id,
        target.fullName,
        'Send UPDATE_PASSWORD Email',
        `Gửi mail hành động Keycloak UPDATE_PASSWORD tới email ${target.email}`,
        'SUCCESS'
      );
      return {
        success: true,
        message: `Đã gửi liên kết đặt lại mật khẩu Keycloak tới email ${target.email}`,
      };
    }

    if (newPassword) {
      addLog(
        id,
        target.fullName,
        'Direct Password Reset',
        `ADMIN thay đổi trực tiếp mật khẩu cho tài khoản Keycloak ${target.username}`,
        'SUCCESS'
      );
      return {
        success: true,
        message: `Đặt lại mật khẩu thành công cho tài khoản Keycloak [${target.username}]`,
      };
    }

    return { success: false, message: 'Cần nhập mật khẩu mới hoặc chọn gửi email' };
  };

  // Update Keycloak Server Configuration
  const updateKeycloakConfig = (config: Partial<KeycloakConfig>) => {
    setKeycloakConfig((prev) => ({
      ...prev,
      ...config,
      connectionStatus: 'connected',
      lastSyncAt: `Vừa cập nhật (${new Date().toLocaleTimeString('vi-VN')})`,
    }));
  };

  // Sync Users from Keycloak API
  const syncKeycloakUsers = async (): Promise<boolean> => {
    setKeycloakConfig((prev) => ({ ...prev, connectionStatus: 'connecting' }));
    
    // Simulate API network request delay
    await new Promise((resolve) => setTimeout(resolve, 1200));

    setKeycloakConfig((prev) => ({
      ...prev,
      connectionStatus: 'connected',
      lastSyncAt: `Vừa đồng bộ thành công (${new Date().toLocaleTimeString('vi-VN')})`,
    }));

    addLog(
      'system',
      'Keycloak Realm Sync Engine',
      'Keycloak Admin REST API Sync',
      `Đồng bộ hoàn tất ${staffs.length} tài khoản từ Realm [${keycloakConfig.realm}]`,
      'SUCCESS'
    );

    return true;
  };

  const resetToDefaultData = () => {
    setStaffs(initialStaffs);
    setKeycloakConfig(initialKeycloakConfig);
    setActivityLogs(initialStaffLogs);
    localStorage.removeItem(STAFF_STORAGE_KEY);
    localStorage.removeItem(KEYCLOAK_CONFIG_STORAGE_KEY);
    localStorage.removeItem(STAFF_LOGS_STORAGE_KEY);
  };

  return (
    <StaffContext.Provider
      value={{
        staffs,
        keycloakConfig,
        activityLogs,
        addStaff,
        updateStaff,
        deleteStaff,
        toggleStaffStatus,
        updateStaffRole,
        resetPassword,
        updateKeycloakConfig,
        syncKeycloakUsers,
        resetToDefaultData,
      }}
    >
      {children}
    </StaffContext.Provider>
  );
};

export const useStaff = () => {
  const context = useContext(StaffContext);
  if (!context) {
    throw new Error('useStaff must be used within a StaffProvider');
  }
  return context;
};
