import * as React from "react";
import { useNavigate } from "react-router-dom";
import { NavigationItem } from "./NavigationItem";
import {
    navigationItems,
    myNdasNavigationItem,
    myUnlocksNavigationItem,
} from "../../utils/ProfileItems";
import { dataContext } from "../../context/dataContext";
import { authContext } from "../../context/authContext";
import { useBuyerHasNdas } from "../../hooks/useBuyerHasNdas";

export function Sidebar() {
    const navigate = useNavigate();
    const hasBuyerNdas = useBuyerHasNdas();

    const sidebarNavItems = React.useMemo(() => {
        const base = [...navigationItems, myUnlocksNavigationItem];
        if (!hasBuyerNdas) return base;
        return [...base, myNdasNavigationItem];
    }, [hasBuyerNdas]);

    const [isOpen, setIsOpen] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(0);
    const sidebarRef = React.useRef(null);
    const { profileActiveIndex, setProfileActiveIndex } = React.useContext(dataContext);
    const { Logout } = React.useContext(authContext);

    React.useEffect(() => {
        if (typeof profileActiveIndex === "number") {
            setActiveIndex(profileActiveIndex);
        }
    }, [profileActiveIndex]);
    
    // Close sidebar when clicking outside
    React.useEffect(() => {
        function handleClickOutside(event) {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const toggleSidebar = () => {
        setIsOpen(!isOpen);
    };

    const handleItemClick = (index) => {
        const item = sidebarNavItems[index];
        if (item.action === "logout") {
            Logout();
            setIsOpen(false);
            return;
        }
        if (item.route) {
            // Pass the current active tab so pressing Back restores it
            navigate(item.route, { state: { fromTab: activeIndex } });
            setIsOpen(false);
            return;
        }
        setActiveIndex(index);
        setIsOpen(false);
        setProfileActiveIndex(index);
    };

    // Get active item for mobile display
    const activeItem = sidebarNavItems[activeIndex];

    return (
        <div ref={sidebarRef} className="relative z-10">
            {/* Mobile: Quick Access Icons Bar */}
            <div className="hidden max-md:block mb-3">
                <div className="flex items-center justify-between gap-2 p-2 bg-ps-bg rounded-xl border border-ps-border/50">
                    {sidebarNavItems.slice(0, 5).map((item, index) => (
                        <button
                            key={item.label}
                            onClick={() => handleItemClick(index)}
                            className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200 min-w-[60px] ${
                                activeIndex === index 
                                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-500/30' 
                                    : 'hover:bg-ink/10'
                            }`}
                        >
                            <img
                                src={item.icon}
                                alt={item.altText}
                                className={`object-contain w-5 h-5 ${activeIndex === index ? 'brightness-0 invert' : ''}`}
                            />
                            <span className={`text-[10px] mt-1 truncate max-w-[50px] ${
                                activeIndex === index ? 'text-white font-semibold' /* theme-ok: white on the active gradient */ : 'text-ps-meta'
                            }`}>
                                {item.label.split(' ')[0]}
                            </span>
                        </button>
                    ))}
                    {/* More button */}
                    <button
                        onClick={toggleSidebar}
                        className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-200 min-w-[60px] ${
                            isOpen ? 'bg-ink/20' : 'hover:bg-ink/10'
                        }`}
                    >
                        <div className="relative">
                            <svg className="w-5 h-5 text-ps-fg2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-pink-500 rounded-full animate-pulse"></span>
                        </div>
                        <span className="text-[10px] mt-1 text-ps-meta">More</span>
                    </button>
                </div>
            </div>

            {/* Mobile: Expanded Menu Dropdown */}
            <div
                className={`
                    hidden max-md:block overflow-hidden transition-all duration-300 ease-in-out
                    ${isOpen ? 'max-h-[500px] opacity-100 mb-4' : 'max-h-0 opacity-0'}
                `}
            >
                <div className="bg-ps-bg rounded-xl border border-purple-500/30 shadow-2xl shadow-purple-500/10 overflow-hidden">
                    <div className="px-4 py-3 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border-b border-ink/10">
                        <h3 className="text-sm font-semibold text-ink">All Menu Options</h3>
                        <p className="text-xs text-ps-meta">Manage your account</p>
                    </div>
                    <div className="py-2">
                        {sidebarNavItems.map((item, index) => (
                            <div key={item.label} onClick={() => handleItemClick(index)}>
                                <NavigationItem
                                    {...item}
                                    tabIndex={index + 1}
                                    isActive={activeIndex === index}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Desktop: Full Sidebar */}
            <div className="max-md:hidden">
                <div className="bg-ink/[0.03] backdrop-blur-2xl rounded-[2rem] border border-ink/5 shadow-2xl overflow-hidden min-w-[240px] w-[300px]">
                    {/* Sidebar Header */}
                    <div className="px-10 py-12 border-b border-ink/5">
                        <h3 className="text-2xl font-semibold text-ink tracking-tight uppercase leading-tight">Account</h3>
                        <p className="text-[10px] text-purple-400/80 mt-1.5 font-bold uppercase tracking-wide">Secure Dashboard</p>
                    </div>
                    
                    {/* Navigation Items */}
                    <div className="py-8 px-4 space-y-2">
                        {sidebarNavItems.map((item, index) => (
                            <div key={item.label} onClick={() => handleItemClick(index)}>
                                <NavigationItem
                                    {...item}
                                    tabIndex={index + 1}
                                    isActive={activeIndex === index}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}