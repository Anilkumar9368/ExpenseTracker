import React, { memo, useCallback, useEffect, useState } from "react";
import { profileStyles } from "../assets/dummyStyles.js";
import Modal from "react-modal";
import { Eye, EyeOff, User, X, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import axios from "axios";

const BASE_URL = "https://expensetracker-w75z.onrender.com/api";

// IMPORTANT
Modal.setAppElement("#root");

const PasswordInput = memo(
  ({ name, label, value, error, showField, onToggle, onChange, disabled }) => (
    <div>
      <label className={profileStyles.passwordLabel}>{label}</label>

      <div className={profileStyles.passwordContainer}>
        <input
          type={showField ? "text" : "password"}
          name={name}
          value={value}
          onChange={onChange}
          className={`${profileStyles.inputWithError} ${
            error ? "border-red-300" : "border-gray-200"
          }`}
          placeholder={`Enter ${label.toLowerCase()}`}
          disabled={disabled}
        />

        <button
          type="button"
          onClick={onToggle}
          className={profileStyles.passwordToggle}
          disabled={disabled}
        >
          {showField ? (
            <EyeOff className="w-5 h-5" />
          ) : (
            <Eye className="w-5 h-5" />
          )}
        </button>
      </div>

      {error && <p className={profileStyles.errorText}>{error}</p>}
    </div>
  )
);

PasswordInput.displayName = "PasswordInput";

const Profile = ({ onUpdateProfile, onLogout }) => {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: "",
    email: "",
  });

  const [tempUser, setTempUser] = useState({
    name: "",
    email: "",
  });

  const [editMode, setEditMode] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [passwordErrors, setPasswordErrors] = useState({});

  const [loading, setLoading] = useState(false);

  // =========================
  // AUTH TOKEN
  // =========================

  const getAuthToken = useCallback(() => {
    return localStorage.getItem("token");
  }, []);

  // =========================
  // API REQUEST
  // =========================

  const handleApiRequest = useCallback(
    async (method, endpoint, data = null) => {
      const token = getAuthToken();

      if (!token) {
        toast.error("Please login first");
        navigate("/login");
        return null;
      }

      try {
        setLoading(true);

        const config = {
          method,
          url: `${BASE_URL}${endpoint}`,

          // IMPORTANT FIX
          headers: {
            Authorization: `Bearer ${token}`,
          },
        };

        if (data) {
          config.data = data;
        }

        const response = await axios(config);

        return response.data;
      } catch (error) {
        console.error(`${method} request error:`, error);

        if (error.response?.status === 401) {
          toast.error("Session expired. Please login again.");
          localStorage.removeItem("token");
          navigate("/login");
        }

        throw error;
      } finally {
        setLoading(false);
      }
    },
    [getAuthToken, navigate]
  );

  // =========================
  // FETCH USER DATA
  // =========================

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const data = await handleApiRequest("get", "/user/me");

        if (data) {
          const userData = data.user || data;

          setUser({
            name: userData.name || "",
            email: userData.email || "",
          });

          setTempUser({
            name: userData.name || "",
            email: userData.email || "",
          });
        }
      } catch (error) {
        toast.error("Failed to load user data");
      }
    };

    fetchUserData();
  }, [handleApiRequest]);

  // =========================
  // INPUT HANDLERS
  // =========================

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;

    setTempUser((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const handlePasswordChange = useCallback((e) => {
    const { name, value } = e.target;

    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPasswordErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  }, []);

  // =========================
  // PASSWORD TOGGLE
  // =========================

  const togglePasswordVisibility = useCallback((field) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  }, []);

  // =========================
  // SAVE PROFILE
  // =========================

  const handleSaveProfile = async () => {
    try {
      const data = await handleApiRequest(
        "put",
        "/user/profile",
        tempUser
      );

      if (data) {
        const updatedUser = data.user || tempUser;

        setUser(updatedUser);
        setTempUser(updatedUser);

        setEditMode(false);

        if (onUpdateProfile) {
          onUpdateProfile(updatedUser);
        }

        toast.success("Profile updated successfully!");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to update profile"
      );
    }
  };

  const handleCancelEdit = useCallback(() => {
    setTempUser(user);
    setEditMode(false);
  }, [user]);

  // =========================
  // PASSWORD VALIDATION
  // =========================

  const validatePassword = useCallback(() => {
    const errors = {};

    if (!passwordData.current) {
      errors.current = "Current password is required";
    }

    if (!passwordData.new) {
      errors.new = "New password is required";
    } else if (passwordData.new.length < 8) {
      errors.new = "Password must be at least 8 characters";
    }

    if (passwordData.new !== passwordData.confirm) {
      errors.confirm = "Passwords do not match";
    }

    setPasswordErrors(errors);

    return Object.keys(errors).length === 0;
  }, [passwordData]);

  // =========================
  // CHANGE PASSWORD
  // =========================

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!validatePassword()) return;

    try {
      await handleApiRequest("put", "/user/password", {
        currentPassword: passwordData.current,
        newPassword: passwordData.new,
      });

      toast.success("Password changed successfully!");

      setShowPasswordModal(false);

      setPasswordData({
        current: "",
        new: "",
        confirm: "",
      });

      setPasswordErrors({});

      setShowPassword({
        current: false,
        new: false,
        confirm: false,
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to change password"
      );
    }
  };

  // =========================
  // LOGOUT
  // =========================

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");

    if (onLogout) {
      onLogout();
    }

    navigate("/login");
  }, [navigate, onLogout]);

  // =========================
  // CLOSE MODAL
  // =========================

  const closePasswordModal = useCallback(() => {
    if (!loading) {
      setShowPasswordModal(false);

      setPasswordData({
        current: "",
        new: "",
        confirm: "",
      });

      setPasswordErrors({});

      setShowPassword({
        current: false,
        new: false,
        confirm: false,
      });
    }
  }, [loading]);

  return (
    <div className={profileStyles.container}>
      <ToastContainer position="top-right" autoClose={2000} />

      <div className={profileStyles.mainContainer}>
        {/* HEADER */}
        <div className={profileStyles.header}>
          <div className={profileStyles.avatar}>
            <User className="w-12 h-12 text-white" />
          </div>

          <h1 className={profileStyles.userName}>
            {user.name || "Loading..."}
          </h1>

          <p className={profileStyles.userEmail}>
            {user.email || "Loading..."}
          </p>
        </div>

        {/* CONTENT */}
        <div className={profileStyles.content}>
          <div className={profileStyles.grid}>
            {/* PERSONAL INFO */}
            <div className={profileStyles.card}>
              <div className="flex justify-between items-center mb-6">
                <h2 className={profileStyles.cardTitle}>
                  <User className={profileStyles.icon} />
                  Personal Information
                </h2>

                {!editMode && (
                  <button
                    onClick={() => setEditMode(true)}
                    className={profileStyles.editButton}
                    disabled={loading}
                  >
                    Edit
                  </button>
                )}
              </div>

              {editMode ? (
                <div className="space-y-4">
                  <div>
                    <label className={profileStyles.label}>
                      Full Name
                    </label>

                    <input
                      type="text"
                      name="name"
                      value={tempUser.name}
                      onChange={handleInputChange}
                      className={profileStyles.input}
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label className={profileStyles.label}>
                      Email Address
                    </label>

                    <input
                      type="email"
                      name="email"
                      value={tempUser.email}
                      onChange={handleInputChange}
                      className={profileStyles.input}
                      disabled={loading}
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSaveProfile}
                      className={profileStyles.buttonPrimary}
                      disabled={loading}
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      onClick={handleCancelEdit}
                      className={profileStyles.buttonSecondary}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className={profileStyles.label}>Full Name</p>

                    <p className="font-medium text-gray-800">
                      {user.name}
                    </p>
                  </div>

                  <div>
                    <p className={profileStyles.label}>
                      Email Address
                    </p>

                    <p className="font-medium text-gray-800">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* SECURITY */}
            <div className={profileStyles.card}>
              <h2 className={profileStyles.cardTitle}>
                <Lock className={profileStyles.icon} />
                Account Security
              </h2>

              <div className="space-y-4">
                <div className={profileStyles.securityItem}>
                  <div>
                    <p className={profileStyles.securityText}>
                      Password
                    </p>
                  </div>

                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className={profileStyles.changeButton}
                    disabled={loading}
                  >
                    Change Password
                  </button>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className={`${profileStyles.buttonPrimary} mt-6 w-full hover:opacity-90 transition-opacity`}
                disabled={loading}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PASSWORD MODAL */}
      <Modal
        isOpen={showPasswordModal}
        onRequestClose={closePasswordModal}
        contentLabel="Change Password"
        className="modal"
        overlayClassName="modal-overlay"
        shouldCloseOnOverlayClick={!loading}
        shouldCloseOnEsc={!loading}
      >
        <div className={profileStyles.modalContent}>
          <div className={profileStyles.modalHeader}>
            <h3 className={profileStyles.modalTitle}>
              Change Password
            </h3>

            <button
              onClick={closePasswordModal}
              className="text-gray-500 hover:text-gray-800"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="space-y-4 lg:-mx-20"
          >
            <PasswordInput
              name="current"
              label="Current Password"
              value={passwordData.current}
              error={passwordErrors.current}
              showField={showPassword.current}
              onToggle={() =>
                togglePasswordVisibility("current")
              }
              onChange={handlePasswordChange}
              disabled={loading}
            />

            <PasswordInput
              name="new"
              label="New Password"
              value={passwordData.new}
              error={passwordErrors.new}
              showField={showPassword.new}
              onToggle={() =>
                togglePasswordVisibility("new")
              }
              onChange={handlePasswordChange}
              disabled={loading}
            />

            <PasswordInput
              name="confirm"
              label="Confirm New Password"
              value={passwordData.confirm}
              error={passwordErrors.confirm}
              showField={showPassword.confirm}
              onToggle={() =>
                togglePasswordVisibility("confirm")
              }
              onChange={handlePasswordChange}
              disabled={loading}
            />

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className={profileStyles.buttonPrimary}
                disabled={loading}
              >
                {loading ? "Updating..." : "Update Password"}
              </button>

              <button
                type="button"
                onClick={closePasswordModal}
                className={profileStyles.buttonSecondary}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};

export default Profile;