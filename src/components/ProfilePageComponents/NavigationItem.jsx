import * as React from "react";
import { motion } from "framer-motion";

export function NavigationItem({ icon, label, isActive, altText, tabIndex = 0 }) {
    return (
        <motion.div
            whileHover={{ x: 4 }}
            className={`
                relative flex gap-3 items-center px-4 py-3 mx-2 my-1 rounded-xl cursor-pointer transition-all duration-200 group
                ${isActive 
                    ? "text-white bg-gradient-to-r from-purple-600 to-purple-500 shadow-lg shadow-purple-500/20" 
                    : "text-ps-meta hover:text-ink hover:bg-ink/5"}
            `}
            role="button"
            tabIndex={tabIndex}
            aria-current={isActive ? "page" : undefined}
        >
            {isActive && (
                <motion.div 
                    layoutId="activeTabBackground"
                    className="absolute inset-0 bg-ink/[0.08] backdrop-blur-md rounded-2xl border border-ink/10 shadow-[0_0_20px_rgba(168,85,247,0.1)]"
                />
            )}
            
            <div className="relative z-10 flex items-center gap-4 w-full">
                <img
                    src={icon}
                    alt={altText}
                    className={`object-contain w-5 h-5 transition-all duration-500 ${isActive ? 'brightness-0 invert scale-110' : 'opacity-80 group-hover:opacity-100'}`}
                />
                <div className={`text-[13px] font-bold tracking-tight transition-all duration-500 ${isActive ? 'text-white translate-x-1' /* theme-ok: white on the purple active pill */ : 'text-ink/70 group-hover:text-ink'}`}>
                    {label}
                </div>
            </div>
        </motion.div>
    );
}
