import {useState} from "react";

export const Taiwind = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [theme, setTheme] = useState("light")

    return (
        <div className={`${theme} min-h-screen`}>
            <button className="text-xl cursor-pointer" onClick={() => setTheme(theme == "light"? "dark": "light")}>=</button>
            {/*Navbar*/}
            <div className="flex items-center justify-between bg-amber-300 text-white p-4 dark:bg-slate-800">
                <div className="font-bold">Logo</div>
                {/*Desktop Nav*/}
                <div className="hidden sm:flex flex-row gap-4 text-rose-400">
                    <span>Home</span>
                    <span>About</span>
                    <span>Contact</span>
                </div>
                <button className="text-xl cursor-pointer sm:hidden" onClick={() => setIsOpen(!isOpen)}>=</button>
            </div>
            {/*Mobile Nav*/}
            {isOpen && (
                <div className="flex flex-col gap-4 text-rose-400 text-center sm:hidden">
                    <span>Home</span>
                    <span>About</span>
                    <span>Contact</span>
                </div>
            )}
            <div className="grid sm:grid-cols-2 md:grid-cols-3 p-6 gap-6 ">
                <div className="bg-blue-400 p-4 rounded-2xl">Feature One</div>
                <div className="hover:bg-amber-600 hover:scale-110 transition-all duration-300">Feature Two</div>
                <div>Feature Three</div>
                <div>Feature Four</div>
                <div>Feature Five</div>
                <div>Feature Six</div>
            </div>
        </div>
    )

}