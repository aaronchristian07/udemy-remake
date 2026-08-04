import { ERROR_THEMES } from "../../util/styles";
import { useEffect, useState } from "react";
import type { UserProfile } from "../../dto/userDto";
import { updateProfileApi, getUserProfileApi, uploadProfilePictureApi } from "../../api/auth/userApi";
import { handleInput } from "../../util/fmt";

interface ProfileEditHeaderProps {
    profile: UserProfile | null;
    isOwner: boolean;
    accessToken: string | null;
    onProfileUpdate?: (updatedProfile: UserProfile) => void;
}

export function ProfileEditHeader({ profile, isOwner, accessToken, onProfileUpdate }: ProfileEditHeaderProps) {
    const [editMode, setEditMode] = useState<boolean>(false);
    const [editedUsername, setEditedUsername] = useState<string>("");
    const [editedEmail, setEditedEmail] = useState<string>("");
    const [editedBio, setEditedBio] = useState<string>("");
    const [editedProfilePicture, setEditedProfilePicture] = useState<string>("");
    const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
    const [editLoading, setEditLoading] = useState<boolean>(false);
    const [editError, setEditError] = useState<string>("");

    useEffect(() => {
        if (profile) {
            setEditedProfilePicture(profile.profile_pic || "");
        }
    }, [profile]);

    const handleEnterEditMode = () => {
        if (profile) {
            setEditedUsername(profile.username);
            setEditedEmail(profile.email);
            setEditedBio(profile.bio || "");
            setEditedProfilePicture(profile.profile_pic || "");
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

            let profilePictureKey: string | undefined = undefined;

            if (profilePictureFile) {
                const uploadResult = await uploadProfilePictureApi({
                    file: profilePictureFile,
                    setError: setEditError
                });

                if (!uploadResult) {
                    return;
                }

                profilePictureKey = uploadResult.key;
            }

            const success = await updateProfileApi({
                username: editedUsername,
                email: editedEmail,
                bio: editedBio || null,
                profilePicture: profilePictureKey,
                accessToken,
                setError: setEditError
            });
            if (success) {
                const updatedProfileResponse = await getUserProfileApi({
                    req: {
                        userId: profile.id,
                        accessToken
                    },
                    setError: setEditError
                });

                if (updatedProfileResponse) {
                    onProfileUpdate?.(updatedProfileResponse);
                }
                alert("Profile updated successfully!");
                handleExitEditMode();
            }
        } finally {
            setEditLoading(false);
        }
    };

    return (
        <>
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
                        {profile ? (
                            <img
                                src={editedProfilePicture || "/images/avatar.png"}
                                alt="profile picture"
                                loading="eager"
                                decoding="async"
                                className="w-20 h-20 rounded-full object-cover flex-shrink-0"
                            />
                        ) : (
                            <div className="w-20 h-20 rounded-full bg-zinc-700 animate-pulse flex-shrink-0" />
                        )}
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
        </>
    );
}
