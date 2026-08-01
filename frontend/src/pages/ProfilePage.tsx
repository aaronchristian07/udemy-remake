import { Eye, EyeOff, BookOpen, X } from "react-feather";
import { useNavigate } from "react-router";
import { BUTTON_THEMES, ERROR_THEMES, INPUT_THEMES, LEVEL_BADGE } from "../util/styles";
import { useEffect, useState } from "react";
import type { GetUserProfileRequest, UserProfile } from "../dto/userDto";
import { changePasswordApi, getUserProfileApi, updateBioApi, updateProfileApi } from "../api/auth/userApi";
import { getEnrolledCourses, getEnrolledCoursesByUserID } from "../api/course/courseApi";
import type { CourseProgressResponse } from "../dto/course/courseDto";
import { useAuthStore } from "../stores/authStore";
import type { ChangePasswordRequest } from "../dto/authDto";
import { handleInput } from "../util/fmt";
import { useParams } from "react-router";

const ProfilePage = () => {
    const navigate = useNavigate();
    const { userId: paramUserId } = useParams<{ userId?: string }>();

    const user = useAuthStore.getState().user;
    const accessToken = useAuthStore.getState().accessToken;

    const targetUserId = paramUserId ?? user?.id;
    const isOwner = !paramUserId || paramUserId === user?.id.toString();

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [isVisible, setIsVisible] = useState<boolean>(false);

    const [completedCourses, setCompletedCourses] = useState<CourseProgressResponse[]>([]);
    const [completedLoading, setCompletedLoading] = useState<boolean>(true);
    const [completedError, setCompletedError] = useState<string>("");

    const [password, setPassword] = useState<string>("");
    const [confirmPassword, setConfirmPassword] = useState<string>("");

    const [error, setError] = useState<string>("");
    const [formError, setFormError] = useState<string>("");

    const [showBioModal, setShowBioModal] = useState<boolean>(false);
    const [bioInput, setBioInput] = useState<string>("");
    const [bioLoading, setBioLoading] = useState<boolean>(false);
    const [bioError, setBioError] = useState<string>("");

    const [editMode, setEditMode] = useState<boolean>(false);
    const [editedUsername, setEditedUsername] = useState<string>("");
    const [editedEmail, setEditedEmail] = useState<string>("");
    const [editedBio, setEditedBio] = useState<string>("");
    const [editedProfilePicture, setEditedProfilePicture] = useState<string>("");
    const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
    const [editLoading, setEditLoading] = useState<boolean>(false);
    const [editError, setEditError] = useState<string>("");

    const validateInputs = (): boolean => {
        if (password === "") { setFormError("Enter a password"); return false; }
        if (password.length < 5 || password.length > 20) { setFormError("Password must be between 5 to 20 characters"); return false; }
        if (password !== confirmPassword) { setFormError("Passwords are not the same"); return false; }
        return true;
    };

    const handleSubmit = async () => {
        if (loading) return;
        setLoading(true);
        setFormError("");
        try {
            if (!validateInputs()) return;
            if (!profile || !accessToken) return;
            const req: ChangePasswordRequest = {
                email: profile.email,
                newPassword: password,
                accessToken,
            };
            const response = await changePasswordApi({ req, setError: setFormError });
            if (response) resetForm();
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setPassword("");
        setConfirmPassword("");
        setFormError("");
        alert("Password reset successfully!");
    };

    const handleOpenBioModal = () => {
        setBioInput(profile?.bio ?? "");
        setBioError("");
        setShowBioModal(true);
    };

    const handleCloseBioModal = () => {
        setShowBioModal(false);
        setBioInput("");
        setBioError("");
    };

    const handleSaveBio = async () => {
        if (bioLoading) return;
        setBioLoading(true);
        setBioError("");
        try {
            if (!accessToken) return;
            const success = await updateBioApi({
                bio: bioInput || null,
                accessToken,
                setError: setBioError
            });
            if (success) {
                setProfile(prev => prev ? { ...prev, bio: bioInput } : null);
                handleCloseBioModal();
                alert("Bio updated successfully!");
            }
        } finally {
            setBioLoading(false);
        }
    };

    const handleEnterEditMode = () => {
        if (profile) {
            setEditedUsername(profile.username);
            setEditedEmail(profile.email);
            setEditedBio(profile.bio || "");
            setEditedProfilePicture(profile.profilePicture || "");
            setEditError("");
            setEditMode(true);
        }
    };

    const handleExitEditMode = () => {
        setEditMode(false);
        setEditedUsername("");
        setEditedEmail("");
        setEditedBio("");
        setEditedProfilePicture("");
        setProfilePictureFile(null);
        setEditError("");
    };

    const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setProfilePictureFile(file);
            const reader = new FileReader();
            reader.onload = (event) => {
                setEditedProfilePicture(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveProfile = async () => {
        if (editLoading) return;
        setEditLoading(true);
        setEditError("");
        try {
            if (!accessToken || !profile) return;
            const success = await updateProfileApi({
                username: editedUsername,
                email: editedEmail,
                bio: editedBio || null,
                profilePicture: editedProfilePicture || null,
                accessToken,
                setError: setEditError
            });
            if (success) {
                setProfile(prev => prev ? {
                    ...prev,
                    username: editedUsername,
                    email: editedEmail,
                    bio: editedBio,
                    profilePicture: editedProfilePicture
                } : null);
                handleExitEditMode();
                alert("Profile updated successfully!");
            }
        } finally {
            setEditLoading(false);
        }
    };

    useEffect(() => {
        if (!targetUserId || !accessToken) return;
        setLoading(true);
        const req: GetUserProfileRequest = { userId: Number(targetUserId), accessToken };
        getUserProfileApi({ req, setError }).then((response) => {
            if (response) {
                setProfile(response);
                setEditedProfilePicture(response.profilePicture || "");
            }
        }).finally(() => setLoading(false));
    }, [targetUserId, accessToken]);

    useEffect(() => {
        if (!targetUserId || !accessToken) return;
        setCompletedLoading(true);
        const fetchCourses = isOwner
            ? getEnrolledCourses("completed", setCompletedError)
            : getEnrolledCoursesByUserID(Number(targetUserId), "completed", setCompletedError);

        fetchCourses.then((data) => {
            setCompletedCourses(data);
            setCompletedLoading(false);
        });
    }, [targetUserId, accessToken, isOwner]);

    return (
        <main className="bg-[#141414] w-full py-10 gap-5 flex flex-col items-center overflow-y-auto [scrollbar-color:_#6b7280_#141414]">
            {error && <p className={ERROR_THEMES["text"]}>{error}</p>}

            <div className="flex gap-6 rounded-lg bg-[#1b1b1b] w-4/5 border-2 border-zinc-800 py-3 px-6 items-center">
                {editMode ? (
                    <>
                        <label className="w-20 h-20 rounded-full cursor-pointer flex-shrink-0 overflow-hidden bg-zinc-700 flex items-center justify-center">
                            <img src={editedProfilePicture || "/images/avatar.png"} alt="profile picture" className="w-full h-full object-cover" />
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleProfilePictureChange}
                                className="hidden"
                            />
                        </label>
                        <div className="flex-1 flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-zinc-400 font-medium">Username</label>
                                <input
                                    type="text"
                                    value={editedUsername}
                                    onChange={(e) => setEditedUsername(handleInput(e.target.value))}
                                    className="w-full bg-[#141414] border border-zinc-700 rounded-md px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-zinc-400 font-medium">Email</label>
                                <input
                                    type="email"
                                    value={editedEmail}
                                    onChange={(e) => setEditedEmail(e.target.value)}
                                    className="w-full bg-[#141414] border border-zinc-700 rounded-md px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-zinc-400 font-medium">Bio</label>
                                <textarea
                                    value={editedBio}
                                    onChange={(e) => setEditedBio(e.target.value)}
                                    placeholder="Write your bio (optional)"
                                    className="w-full bg-[#141414] border border-zinc-700 rounded-md px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 resize-none text-sm"
                                    rows={2}
                                    maxLength={500}
                                />
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <img src={editedProfilePicture || "/images/avatar.png"} alt="profile picture" className="w-20 h-20 rounded-full object-cover flex-shrink-0" />
                        <div>
                            <p className="font-semibold">{profile?.username ?? "-"}</p>
                            <p className="font-semibold text-zinc-400">{profile?.email}</p>
                        </div>
                    </>
                )}

                {isOwner && (
                    <div className="ml-auto flex gap-2 items-center">
                        {editMode ? (
                            <>
                                <button
                                    onClick={handleSaveProfile}
                                    disabled={editLoading}
                                    className="px-3 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors disabled:opacity-50"
                                >
                                    <a className="font-serif cursor-pointer">{editLoading ? "Saving..." : "Save Changes"}</a>
                                </button>
                                <button
                                    onClick={handleExitEditMode}
                                    disabled={editLoading}
                                    className="px-3 py-2 bg-zinc-700 text-white rounded-md hover:bg-zinc-600 transition-colors disabled:opacity-50"
                                >
                                    <a className="font-serif cursor-pointer">Cancel</a>
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={handleEnterEditMode}
                                className="px-3 py-2 bg-white rounded-md flex items-center hover:bg-zinc-100 transition-colors"
                            >
                                <a className="font-serif text-black cursor-pointer text-sm">Edit Profile</a>
                            </button>
                        )}
                    </div>
                )}
            </div>

            {editError && <p className={`w-4/5 ${ERROR_THEMES["text"]}`}>{editError}</p>}

            <div className="flex w-4/5 gap-5">
                <div className="gap-4 rounded-lg bg-[#1b1b1b] w-3/5 border-2 border-zinc-800 py-4 px-6">
                    <p className="font-serif tracking-wide">About</p>
                    <p className="text-zinc-400">{profile?.bio ?? "No bio yet."}</p>
                    <br />
                    <hr className="text-zinc-600" />
                    <br />
                    <p className="font-serif tracking-wide">Account Details</p>
                    <div className="flex gap-5">
                        <div>
                            <p className="text-sm text-zinc-400">Email</p>
                            <p className="text-sm text-zinc-400">Courses enrolled</p>
                            <p className="text-sm text-zinc-400">Courses completed</p>
                        </div>
                        <div>
                            <p className="text-sm font-semibold">{profile?.email ?? "-"}</p>
                            <p className="text-sm font-semibold">{profile?.enrolled_count ?? "-"}</p>
                            <p className="text-sm font-semibold">{profile?.completed_count ?? "-"}</p>
                        </div>
                    </div>
                </div>

                {isOwner && (
                    <div className="flex flex-col gap-2 rounded-lg bg-[#1b1b1b] w-2/5 border-2 border-zinc-800 py-4 px-6">
                        <p className="text-md text-zinc-400">Change password</p>
                        <p className="text-md">New password</p>
                        <div className={INPUT_THEMES["passwordParent"]}>
                            <input
                                type={isVisible ? "text" : "password"}
                                className={INPUT_THEMES["password"]}
                                value={password}
                                onChange={(e) => setPassword(handleInput(e.target.value))}
                            />
                            <button type="button" onClick={() => setIsVisible(!isVisible)} className="text-white">
                                {isVisible ? <Eye size={20} /> : <EyeOff size={20} />}
                            </button>
                        </div>

                        <p className="text-md">Confirm password</p>
                        <div className={`mb-2 ${INPUT_THEMES["passwordParent"]}`}>
                            <input
                                type={isVisible ? "text" : "password"}
                                className={INPUT_THEMES["password"]}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(handleInput(e.target.value))}
                            />
                            <button type="button" onClick={() => setIsVisible(!isVisible)} className="text-white">
                                {isVisible ? <Eye size={20} /> : <EyeOff size={20} />}
                            </button>
                        </div>

                        <button
                            disabled={loading}
                            className={`mt-2 ${BUTTON_THEMES["submit"]}`}
                            onClick={handleSubmit}
                        >
                            <a className="text-black font-medium font-serif">Update Password</a>
                        </button>

                        {formError && <p className={ERROR_THEMES["text"]}>{formError}</p>}
                    </div>
                )}
            </div>

            <div className="w-4/5">
                <p className="font-serif tracking-wide my-2">Achievements</p>
                <p className="font-serif text-2xl">Completed courses</p>

                {completedError && <p className={`mt-2 ${ERROR_THEMES["text"]}`}>{completedError}</p>}

                <div className="flex flex-col gap-3 mt-3">
                    {completedLoading ? (
                        Array.from({ length: 2 }).map((_, i) => (
                            <div key={i} className="rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden animate-pulse flex gap-4 p-4">
                                <div className="w-32 h-20 bg-zinc-800 rounded-md flex-shrink-0" />
                                <div className="flex flex-col gap-2 flex-1">
                                    <div className="h-4 bg-zinc-700 rounded w-3/4" />
                                    <div className="h-3 bg-zinc-700 rounded w-1/2" />
                                </div>
                            </div>
                        ))
                    ) : completedCourses.length === 0 ? (
                        <p className="font-sans text-zinc-400">No completed courses yet.</p>
                    ) : (
                        completedCourses.map((course) => (
                            <button
                                key={course.id}
                                onClick={() => navigate(`/courses/${course.id}`)}
                                className="w-full rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden text-left hover:border-zinc-600 transition-colors duration-200 active:scale-[0.99] transition-transform flex gap-4 p-4 items-start"
                            >
                                <div className="w-32 h-20 bg-zinc-800 rounded-md flex-shrink-0 overflow-hidden">
                                    <img
                                        src={course.thumbnail_url}
                                        alt={course.title}
                                        className="w-full h-full object-cover"
                                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                                    />
                                </div>
                                <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="font-serif text-white font-semibold leading-snug truncate">{course.title}</p>
                                        <span className="flex-shrink-0 text-xs font-serif px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300">Completed</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-zinc-500 mt-0.5">
                                        <span className={`px-2 py-0.5 rounded-full font-serif capitalize ${LEVEL_BADGE[course.level] ?? ""}`}>{course.level}</span>
                                        <span className="flex items-center gap-1"><BookOpen size={11} />{course.module_count} module{course.module_count !== 1 ? "s" : ""}</span>
                                        <span>{course.category.name}</span>
                                    </div>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>

            {showBioModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-[#1b1b1b] border-2 border-zinc-800 rounded-lg p-6 w-96 max-w-[90vw]">
                        <div className="flex justify-between items-center mb-4">
                            <p className="font-serif text-xl">Edit Bio</p>
                            <button
                                onClick={handleCloseBioModal}
                                className="text-zinc-400 hover:text-white transition-colors"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <textarea
                            value={bioInput}
                            onChange={(e) => setBioInput(e.target.value)}
                            placeholder="Write your bio (optional)"
                            className="w-full bg-[#141414] border border-zinc-700 rounded-md p-3 text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 resize-none"
                            rows={4}
                            maxLength={500}
                        />
                        <p className="text-xs text-zinc-500 mt-2">{bioInput.length}/500 characters</p>

                        {bioError && <p className={`mt-2 ${ERROR_THEMES["text"]}`}>{bioError}</p>}

                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={handleCloseBioModal}
                                className="flex-1 px-4 py-2 bg-zinc-700 text-white rounded-md hover:bg-zinc-600 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveBio}
                                disabled={bioLoading}
                                className={`flex-1 px-4 py-2 bg-white text-black rounded-md font-medium hover:bg-zinc-100 transition-colors disabled:opacity-50 ${bioLoading ? "cursor-not-allowed" : ""}`}
                            >
                                {bioLoading ? "Saving..." : "Save"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
};

export default ProfilePage;