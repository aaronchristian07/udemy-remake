import { Eye, EyeOff, BookOpen } from "react-feather";
import { useNavigate } from "react-router";
import { BUTTON_THEMES, ERROR_THEMES, INPUT_THEMES, LEVEL_BADGE } from "../util/styles";
import { useEffect, useState } from "react";
import type { GetUserProfileRequest, UserProfile } from "../dto/userDto";
import { changePasswordApi, getUserProfileApi } from "../api/auth/userApi";
import { getEnrolledCourses } from "../api/course/courseApi";
import type { CourseProgressResponse } from "../dto/course/courseDto";
import { useAuthStore } from "../stores/authStore";
import type { ChangePasswordRequest } from "../dto/authDto";
import { handleInput } from "../util/fmt";

const ProfilePage = () => {
    const navigate = useNavigate();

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
    
    const user = useAuthStore.getState().user;
    const accessToken = useAuthStore.getState().accessToken;

    const validateInputs = (): boolean => {
        if (password == "") {
            setFormError("Enter a password");
            return false
        }
        if (password.length < 5 || password.length > 20) {
            setFormError("Password must be between 5 to 20 characters")
            return false;
        }
        if (password !== confirmPassword) {
            setFormError("Passwords are not the same")
            return false;
        }
        return true;
    }

    const handleSubmit = async () => {
        if (loading) return;
        setLoading(true)
        setFormError("");
        try {
            if (!validateInputs()) return;
            if (!profile || !accessToken) return;

            const req: ChangePasswordRequest = {
                email: profile?.email,
                newPassword: password,
                accessToken: accessToken
            }
            const response = await changePasswordApi({req, setError: setFormError});
            if (response) resetForm();
        } finally {
            setLoading(false);
        }
    }

    const resetForm = () => {
        setPassword("");
        setConfirmPassword("");
        setFormError("");
        alert("Password reset successfully!")
    }

    const fetchUserProfile = async () => {
        if (loading || !user || !accessToken) return;
        
        setLoading(true);
        try {
            const req: GetUserProfileRequest = {
                userId: user.id,
                accessToken: accessToken,
            };
            const response = await getUserProfileApi({ req, setError });
            if (response) {
                setProfile(response);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUserProfile();
    }, [accessToken, user]);

    useEffect(() => {
        if (!user || !accessToken) return;

        setCompletedLoading(true);
        getEnrolledCourses("completed", setCompletedError).then((data) => {
            setCompletedCourses(data);
            setCompletedLoading(false);
        });
    }, [accessToken, user]);

    return (
        <main className="bg-[#141414] w-full py-10 gap-5 flex flex-col items-center overflow-y-auto [scrollbar-color:_#6b7280_#141414]">
            {error && <p className={ERROR_THEMES["text"]}>{error}</p>}

            <div className="flex gap-4 rounded-lg bg-[#1b1b1b] w-4/5 h-[15vh] border-2 border-zinc-800 py-4 px-6 items-center">
                <img src="/images/avatar.png" alt="profile picture" className="h-[95%] rounded-full object-cover" />

                <div>
                    <p className="font-semibold">{profile?.username ?? "-"}</p>
                    <p className="font-semibold text-zinc-400">{profile?.email}</p>
                </div>

                <button
                    className="px-3 py-4 bg-white h-[40%] rounded-md ml-auto flex items-center"
                >
                    <a className="font-serif text-black">Edit Profile</a>
                </button>
            </div>

            <div className="flex w-4/5 gap-5">
                <div className="gap-4 rounded-lg bg-[#1b1b1b] w-3/5 border-2 border-zinc-800 py-4 px-6">
                    <p className="font-serif tracking-wide">About</p>
                    {/* <p className="text-zinc-400">{profile.bio}</p> */}
                    <p className="text-zinc-400">dummy bio</p>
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
                            {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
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
                            {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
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
            </div>

            <div className="w-4/5">
                <p className="font-serif tracking-wide my-2">Achievements</p>
                <p className="font-serif text-2xl">Completed courses</p>

                {completedError && (
                    <p className={`mt-2 ${ERROR_THEMES["text"]}`}>{completedError}</p>
                )}

                <div className="flex flex-col gap-3 mt-3">
                    {completedLoading ? (
                        Array.from({ length: 2 }).map((_, i) => (
                            <div
                                key={i}
                                className="rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden animate-pulse flex gap-4 p-4"
                            >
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
                                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                                    />
                                </div>

                                <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="font-serif text-white font-semibold leading-snug truncate">
                                            {course.title}
                                        </p>
                                        <span className="flex-shrink-0 text-xs font-serif px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300">
                                            Completed
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-3 text-xs text-zinc-500 mt-0.5">
                                        <span className={`px-2 py-0.5 rounded-full font-serif capitalize ${LEVEL_BADGE[course.level] ?? ""}`}>
                                            {course.level}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <BookOpen size={11} />
                                            {course.module_count} module{course.module_count !== 1 ? "s" : ""}
                                        </span>
                                        <span>{course.category.name}</span>
                                    </div>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>
        </main>
    )
}

export default ProfilePage;