import { Instagram, Linkedin, Twitter, Youtube } from "react-feather";

const SOCIAL_LINKS = [
    { Icon: Twitter,   label: "Twitter" },
    { Icon: Instagram, label: "Instagram" },
    { Icon: Youtube,   label: "YouTube" },
    { Icon: Linkedin,  label: "LinkedIn" },
];  

const FOOTER_LINKS = [
    "About",
    "Courses",
    "Become a Lecturer",
    "Help Center",
    "Privacy Policy",
    "Terms of Service",
];

const GlobalFooter = () => {
    return (
        <footer className="bg-[#141414] border-t border-zinc-800 w-full py-20 flex flex-col items-center gap-5">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-[#1b1b1b] border border-zinc-800 flex items-center justify-center">
                    <span className="font-serif text-[#c67c5e] font-bold text-lg">E</span>
                </div>
                <span className="font-serif text-white text-xl tracking-wide">ESdemy</span>
            </div>

            <p className="font-serif text-zinc-400 text-sm tracking-widest">
                Learn till you excel.
            </p>

            <div className="flex items-center gap-5" aria-label="Social media links">
                {SOCIAL_LINKS.map(({ Icon, label }) => (
                    <button
                        key={label}
                        aria-label={label}
                        className="text-zinc-400 hover:text-[#c67c5e] transition-colors duration-200 cursor-pointer"
                    >
                        <Icon size={18} />
                    </button>
                ))}
            </div>

            <nav className="flex flex-wrap justify-center gap-x-7 gap-y-2" aria-label="Footer navigation">
                {FOOTER_LINKS.map((link) => (
                    <a
                        key={link}
                        className="font-serif text-xs text-zinc-400 hover:text-[#c67c5e] transition-colors duration-200 cursor-pointer tracking-wide"
                    >
                        {link}
                    </a>
                ))}
            </nav>

            <div className="w-10 h-px bg-zinc-700" />

            <p className="text-xs text-zinc-600 tracking-wide">
                © 2026 ESdemy. All rights reserved.
            </p>
        </footer>
    );
};

export default GlobalFooter