export const BUTTON_THEMES = {
    text: "text-white text-sm font-serif active:scale-95 cursor-pointer hover:text-gray-400 transition-all duration-200 ease-in-out",
    confirm: "enabled:cursor-pointer active:scale-95 rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out justify-self-end disabled:bg-gray-400",
    submit: "enabled:cursor-pointer active:scale-95 rounded-md bg-white w-9/10 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out",
    icon: "enabled:cursor-pointer active:scale-85 text-white hover:text-gray-300 transition-all duration-200",
    navbar: {
        active: "text-[#c67c5e] transition-colors duration-300 ease-in-out",
        inactive: " transition-all duration-300 hover:-translate-y-0.5 ease-in-out",
    }
}

export const ERROR_THEMES = {
    text: "mt-8 font-serif text-red-500 text-md"
}

export const INPUT_THEMES = {
    text: "font-serif border border-gray-500 rounded-md h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:outline focus:outline-gray-500 transition-colors duration-300 ease-in-out",
    password: "font-serif h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:border-gray-500 focus:outline focus:outline-gray-500 transition-colors duration-300 ease-in-out",
    password_parent: "border border-gray-500 rounded-md flex flex-row gap-2 items-center w-9/10"
}

// apply overflow-y-auto to pages you want scrollable
// [scrollbar-color:_#6b7280_#000000] -> makes the tracker bg black