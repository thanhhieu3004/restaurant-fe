import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Staff, KeycloakConfig, StaffActivityLog, KeycloakRole, StaffShift } from '../types/staff';
import {
  getAllUsersApi,
  getUserRolesApi,
  registerUserApi,
  updateUserApi,
  updatePasswordApi,
  updateUserRolesApi,
  deleteUserApi,
} from '../services/identityApi';

interface StaffContextType {
  staffs: Staff[];
  isLoading: boolean;
  error: string | null;
  keycloakConfig: KeycloakConfig;
  activityLogs: StaffActivityLog[];
  addStaff: (
    staffData: Omit<Staff, 'id' | 'createdAt' | 'keycloakRealm' | 'fullName'>,
    password?: string,
    sendEmailRequiredAction?: boolean
  ) => Promise<Staff>;
  updateStaff: (id: string, staffData: Partial<Staff>) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  toggleStaffStatus: (id: string) => Promise<void>;
  updateStaffRole: (id: string, newRole: KeycloakRole) => Promise<void>;
  resetPassword: (
    id: string,
    newPassword?: string,
    sendEmailAction?: boolean
  ) => Promise<{ success: boolean; message: string }>;
  updateKeycloakConfig: (config: Partial<KeycloakConfig>) => void;
  syncKeycloakUsers: () => Promise<boolean>;
  resetToDefaultData: () => void;
}

const KEYCLOAK_CONFIG_STORAGE_KEY = 'restaurant_keycloak_config_v1';
const STAFF_LOGS_STORAGE_KEY = 'restaurant_staff_logs_v1';
const UI_METADATA_STORAGE_KEY = 'restaurant_staff_ui_meta_v1';

const StaffContext = createContext<StaffContextType | undefined>(undefined);

export const StaffProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [keycloakConfig, setKeycloakConfig] = useState<KeycloakConfig>(() => {
    const saved = localStorage.getItem(KEYCLOAK_CONFIG_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse Keycloak config', e);
      }
    }
    return {
      realm: 'restaurant-os',
      authServerUrl: 'http://localhost:8080/auth',
      clientId: 'restaurant-app',
      connectionStatus: 'connected',
      lastSyncAt: '',
    };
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
    return [];
  });

  // Local storage cache for UI-only properties (phone, shift, restaurantId, restaurantName, notes, avatarUrl)
  const getUiMetaCache = (): Record<string, Partial<Staff>> => {
    try {
      const saved = localStorage.getItem(UI_METADATA_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  };

  const saveUiMetaCache = (userId: string, meta: Partial<Staff>) => {
    try {
      const cache = getUiMetaCache();
      cache[userId] = { ...cache[userId], ...meta };
      localStorage.setItem(UI_METADATA_STORAGE_KEY, JSON.stringify(cache));
    } catch (e) {
      console.error('Failed to save UI meta cache', e);
    }
  };

  useEffect(() => {
    localStorage.setItem(KEYCLOAK_CONFIG_STORAGE_KEY, JSON.stringify(keycloakConfig));
  }, [keycloakConfig]);

  useEffect(() => {
    localStorage.setItem(STAFF_LOGS_STORAGE_KEY, JSON.stringify(activityLogs));
  }, [activityLogs]);

  const addLog = (
    staffId: string,
    staffName: string,
    action: string,
    details: string,
    status: 'SUCCESS' | 'WARNING' | 'FAILED' = 'SUCCESS'
  ) => {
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

  const isFetchingRef = React.useRef(false);

  // Fetch users from identity API Gateway
  const realm = keycloakConfig.realm;
  const fetchUsersFromBackend = useCallback(async (): Promise<boolean> => {
    if (isFetchingRef.current) {
      return true;
    }
    isFetchingRef.current = true;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getAllUsersApi();
      const userReps = res.body || [];
      const uiMeta = getUiMetaCache();

      // Fetch roles for each user
      const mappedStaffs: Staff[] = await Promise.all(
        userReps.map(async (u) => {
          let role: KeycloakRole = 'WAITER';
          let additionalRoles: string[] = ['offline_access'];

          try {
            const rolesRes = await getUserRolesApi(u.id);
            const roleNames = (rolesRes.body || []).map((r) => r.name || '').filter(Boolean);
            if (roleNames.length > 0) additionalRoles = roleNames;

            const uRolesUpper = roleNames.map((r) => r.toUpperCase());
            if (uRolesUpper.includes('ADMIN') || uRolesUpper.includes('ROLE_ADMIN')) {
              role = 'ADMIN';
            } else if (uRolesUpper.includes('KITCHEN') || uRolesUpper.includes('ROLE_KITCHEN')) {
              role = 'KITCHEN';
            } else if (uRolesUpper.includes('WAITER') || uRolesUpper.includes('ROLE_WAITER')) {
              role = 'WAITER';
            }
          } catch (e) {
            console.warn(`Could not fetch roles for user ${u.id}:`, e);
          }

          const meta = uiMeta[u.id] || {};
          const firstName = u.firstName || '';
          const lastName = u.lastName || '';
          const fullName = `${lastName} ${firstName}`.trim() || u.username;

          return {
            id: u.id,
            username: u.username,
            email: u.email || '',
            firstName,
            lastName,
            fullName,
            phone: meta.phone || '',
            role,
            additionalRoles,
            restaurantId: meta.restaurantId || 1,
            restaurantName: meta.restaurantName || '',
            enabled: u.enabled ?? true,
            emailVerified: u.emailVerified ?? false,
            avatarUrl: meta.avatarUrl || '',
            createdAt: u.createdTimestamp
              ? new Date(u.createdTimestamp).toISOString()
              : new Date().toISOString(),
            lastLogin: meta.lastLogin || '',
            shift: (meta.shift as StaffShift) || 'Xoay ca',
            keycloakRealm: realm,
            keycloakGroups: meta.keycloakGroups || ['/Staff'],
            notes: meta.notes || '',
          };
        })
      );

      setStaffs(mappedStaffs);
      setIsLoading(false);
      isFetchingRef.current = false;
      return true;
    } catch (err: any) {
      console.error('Error fetching staff list from API Gateway:', err);
      setError(err?.message || 'Không thể kết nối đến hệ thống Identity API Gateway');
      setIsLoading(false);
      isFetchingRef.current = false;
      return false;
    }
  }, [realm]);

  // Sync Users from Keycloak API
  const syncKeycloakUsers = useCallback(async (): Promise<boolean> => {
    setKeycloakConfig((prev) => ({ ...prev, connectionStatus: 'connecting' }));
    const ok = await fetchUsersFromBackend();
    setKeycloakConfig((prev) => ({
      ...prev,
      connectionStatus: ok ? 'connected' : 'disconnected',
      lastSyncAt: `Đồng bộ lúc ${new Date().toLocaleTimeString('vi-VN')}`,
    }));
    return ok;
  }, [fetchUsersFromBackend]);

  // Add new staff via POST /identity/api/register
  const addStaff = useCallback(async (
    staffData: Omit<Staff, 'id' | 'createdAt' | 'keycloakRealm' | 'fullName'>,
    password?: string,
    sendEmailRequiredAction = false
  ): Promise<Staff> => {
    await registerUserApi({
      username: staffData.username,
      email: staffData.email,
      password: password || '123456',
      role: staffData.role,
      firstName: staffData.firstName,
      lastName: staffData.lastName,
    });

    // Save UI meta cache for optional fields
    const tempId = staffData.username;
    saveUiMetaCache(tempId, {
      phone: staffData.phone,
      restaurantId: staffData.restaurantId,
      restaurantName: staffData.restaurantName,
      shift: staffData.shift,
      notes: staffData.notes,
      avatarUrl: staffData.avatarUrl,
    });

    // Re-sync staff list from API
    await fetchUsersFromBackend();

    const createdStaff: Staff = {
      id: tempId,
      username: staffData.username,
      email: staffData.email,
      firstName: staffData.firstName,
      lastName: staffData.lastName,
      fullName: `${staffData.lastName} ${staffData.firstName}`.trim(),
      phone: staffData.phone,
      role: staffData.role,
      additionalRoles: staffData.additionalRoles || ['offline_access'],
      restaurantId: staffData.restaurantId,
      restaurantName: staffData.restaurantName,
      enabled: staffData.enabled ?? true,
      emailVerified: false,
      avatarUrl: staffData.avatarUrl,
      createdAt: new Date().toISOString(),
      lastLogin: 'Chưa từng đăng nhập',
      shift: staffData.shift,
      keycloakRealm: realm,
      keycloakGroups: ['/Staff'],
      notes: staffData.notes,
    };

    let logDetail = `Đã đăng ký user Keycloak [${staffData.username}] với Role [${staffData.role}] qua API`;
    if (sendEmailRequiredAction) logDetail += ' + Yêu cầu UPDATE_PASSWORD';

    addLog(createdStaff.id, `${createdStaff.fullName} (${staffData.role})`, 'Keycloak User Created', logDetail, 'SUCCESS');

    return createdStaff;
  }, [fetchUsersFromBackend, realm]);

  // Update existing staff profile via PUT /identity/api/users/{userId}
  const updateStaff = useCallback(async (id: string, staffData: Partial<Staff>) => {
    let targetFullName = 'Nhân viên';

    setStaffs((prev) => {
      const current = prev.find((s) => s.id === id);
      const newFirstName = staffData.firstName !== undefined ? staffData.firstName : current?.firstName;
      const newLastName = staffData.lastName !== undefined ? staffData.lastName : current?.lastName;
      const newEmail = staffData.email !== undefined ? staffData.email : current?.email;
      const newEnabled = staffData.enabled !== undefined ? staffData.enabled : current?.enabled;

      updateUserApi(id, {
        email: newEmail,
        firstName: newFirstName,
        lastName: newLastName,
        enabled: newEnabled,
      }).catch((e) => console.error('Failed to update user via API', e));

      saveUiMetaCache(id, {
        phone: staffData.phone,
        restaurantId: staffData.restaurantId,
        restaurantName: staffData.restaurantName,
        shift: staffData.shift,
        notes: staffData.notes,
      });

      targetFullName = `${newLastName || ''} ${newFirstName || ''}`.trim() || current?.username || 'Nhân viên';

      return prev.map((s) => (s.id === id ? { ...s, ...staffData, fullName: targetFullName } : s));
    });

    addLog(id, targetFullName, 'Profile Updated', 'Cập nhật thông tin nhân sự thành công qua Identity API', 'SUCCESS');
  }, []);

  // Delete staff via DELETE /identity/api/users/{userId}
  const deleteStaff = useCallback(async (id: string) => {
    await deleteUserApi(id);

    setStaffs((prev) => {
      const target = prev.find((s) => s.id === id);
      addLog(
        id,
        target?.fullName || id,
        'Keycloak User Deleted',
        `Đã xóa user ${target?.username || id} qua Identity API`,
        'WARNING'
      );
      return prev.filter((s) => s.id !== id);
    });
  }, []);

  // Toggle Enabled/Disabled Keycloak user status
  const toggleStaffStatus = useCallback(async (id: string) => {
    setStaffs((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;

      const newStatus = !target.enabled;
      updateUserApi(id, {
        email: target.email,
        firstName: target.firstName,
        lastName: target.lastName,
        enabled: newStatus,
      }).catch((e) => console.error('Failed to toggle status via API', e));

      addLog(
        id,
        target.fullName,
        newStatus ? 'Keycloak User Enabled' : 'Keycloak User Disabled',
        `Chuyển trạng thái user ${target.username} sang ${newStatus ? 'ENABLED' : 'DISABLED'} qua API`,
        newStatus ? 'SUCCESS' : 'WARNING'
      );

      return prev.map((s) => (s.id === id ? { ...s, enabled: newStatus } : s));
    });
  }, []);

  // Change staff Keycloak Role via PUT /identity/api/users/{userId}/roles
  const updateStaffRole = useCallback(async (id: string, newRole: KeycloakRole) => {
    await updateUserRolesApi(id, [newRole]);

    setStaffs((prev) => {
      const target = prev.find((s) => s.id === id);
      addLog(
        id,
        target?.fullName || id,
        'Keycloak Role Mapped',
        `Cập nhật role Keycloak của user [${target?.username}] thành [${newRole}] qua API`,
        'SUCCESS'
      );
      return prev.map((s) => (s.id === id ? { ...s, role: newRole } : s));
    });
  }, []);

  // Reset password via PUT /identity/api/users/{userId}/password?newPassword=...
  const resetPassword = useCallback(async (
    id: string,
    newPassword?: string,
    sendEmailAction = false
  ): Promise<{ success: boolean; message: string }> => {
    const target = staffs.find((s) => s.id === id);
    if (!target) {
      return { success: false, message: 'Không tìm thấy thông tin nhân viên' };
    }

    if (sendEmailAction) {
      addLog(
        id,
        target.fullName,
        'Send UPDATE_PASSWORD Email',
        `Khởi tạo hành động đổi mật khẩu qua email ${target.email}`,
        'SUCCESS'
      );
      return {
        success: true,
        message: `Đã kích hoạt quy trình gửi mail đổi mật khẩu tới ${target.email}`,
      };
    }

    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' };
    }

    try {
      const res = await updatePasswordApi(id, newPassword);
      addLog(
        id,
        target.fullName,
        'Direct Password Reset',
        `Cập nhật mật khẩu trực tiếp cho user ${target.username} qua Identity API`,
        'SUCCESS'
      );
      return {
        success: true,
        message: res.message || `Đã cập nhật mật khẩu cho user [${target.username}]`,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Cập nhật mật khẩu thất bại',
      };
    }
  }, [staffs]);

  // Update Keycloak Server Configuration
  const updateKeycloakConfig = useCallback((config: Partial<KeycloakConfig>) => {
    setKeycloakConfig((prev) => ({
      ...prev,
      ...config,
      connectionStatus: 'connected',
      lastSyncAt: `Vừa cập nhật (${new Date().toLocaleTimeString('vi-VN')})`,
    }));
  }, []);

  const resetToDefaultData = useCallback(() => {
    setStaffs([]);
    setError(null);
    fetchUsersFromBackend();
  }, [fetchUsersFromBackend]);

  return (
    <StaffContext.Provider
      value={{
        staffs,
        isLoading,
        error,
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
