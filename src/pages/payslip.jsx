import React, { useRef } from "react";
import { Download, Users } from "lucide-react";
import { useAppContext } from "../hooks/useAppContext";
import { toast } from "sonner";

function Payslip() {
    const { currentUser } = useAppContext();
    const payslipRef = useRef(null);

    const handleDownload = () => {
        toast.info("Downloading Payslip...");
    };

    return (
        <div className="space-y-6 flex flex-col h-full animate-in fade-in duration-700 pb-10">
            {/* Page Header */}
            <div className="flex justify-between items-center px-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tighter mb-1 select-none flex items-center gap-3">
                        <Users size={28} className="text-[#0f4184]" />
                        Payslip
                    </h1>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[4px]">Compensation Statement</p>
                </div>

                <div className="flex items-center gap-4">
                    <button
                        onClick={handleDownload}
                        className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-700 hover:bg-slate-50 transition-all bg-white shadow-sm"
                    >
                        <Download size={16} /> Download
                    </button>
                </div>
            </div>

            {/* Main Application Card */}
            <div className="flex-1 w-full bg-white rounded-[2rem] border border-slate-100 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.04)] overflow-hidden">
                <div 
                    ref={payslipRef}
                    className="p-8 sm:p-12 w-full max-w-7xl mx-auto flex flex-col gap-8"
                >
                    {/* Top Section - Company & Employee details */}
                    <div className="flex flex-col gap-6 border-b border-gray-100 pb-8">
                        {/* Company Header */}
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-[1.25rem] bg-gradient-to-br from-[#0f4184] to-blue-400 flex items-center justify-center text-white font-black text-xl shadow-inner border-2 border-white/20">
                                    N
                                </div>
                                <div className="pt-1">
                                    <h1 className="text-2xl font-black tracking-tight text-[#0f4184] leading-none mb-1.5">Nexi5</h1>
                                    <p className="text-[11px] font-bold text-gray-400 tracking-wide uppercase">Nexi5 (spaliy)</p>
                                </div>
                            </div>
                            <div className="flex gap-10 text-right">
                                <div className="flex flex-col justify-end">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">APRIL 2024</span>
                                    <span className="text-sm font-black text-gray-600">#000256</span>
                                </div>
                                <div className="flex flex-col border-l border-gray-100 pl-6 justify-end">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Pay Period</span>
                                    <span className="text-sm font-black text-gray-800">#000256</span>
                                </div>
                            </div>
                        </div>

                        {/* Employee Info Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-x-8 gap-y-6 pt-6">
                            <div className="flex flex-col gap-2">
                                <h2 className="text-xl font-black text-gray-900 tracking-tight">Devendhar </h2>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Employee ID</p>
                                <div className="text-[11px] font-bold text-gray-500 flex flex-col gap-1.5 mt-2">
                                    <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-[#0f4184]/50 rounded-full"></div> Account - Engineering</span>
                                    <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-[#0f4184]/50 rounded-full"></div> Designat - Software Engineer</span>
                                    <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-[#0f4184]/50 rounded-full"></div> Account # #1234</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-8">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">Employee ID</span>
                                    <span className="text-[15px] font-black text-gray-800">NX0234</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">PAN</span>
                                    <span className="text-[15px] font-black text-gray-800">ABCF654D5S</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-8">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">Department</span>
                                    <span className="text-[15px] font-black text-gray-800">Engineering</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">Bank Account</span>
                                    <span className="text-[15px] font-black text-gray-800">XXXXXXX1234</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-8">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">Pay Period</span>
                                    <span className="text-[15px] font-black text-gray-800">April 2024</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">Date of Joining</span>
                                    <span className="text-[15px] font-black text-gray-800">March 10, 2022</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-8 md:col-start-5 md:row-start-1">
                                <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">UAN</span>
                                    <span className="text-[15px] font-black text-gray-800">100045678901</span>
                                </div>
                                <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5 min-h-[16px]"></span>
                                    <span className="text-[15px] font-black text-gray-800 mt-0.5">XXXXXX1234</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Payroll Details Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Earnings Card */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col group hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                            <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-blue-50/30 rounded-t-3xl">
                                <h3 className="font-black text-[#0f4184] text-[17px] tracking-tight">Earnings</h3>
                                <span className="font-black text-[#0f4184] text-[17px] tracking-tight">₹ 78,450</span>
                            </div>
                            <div className="p-6 flex-1">
                                <table className="w-full">
                                    <tbody className="divide-y divide-gray-50">
                                        {[
                                            { label: "Basic Salary", val: "40,000" },
                                            { label: "House Rent Allowance (HRA)", val: "15,000" },
                                            { label: "Conveyance Allowance", val: "2,000" },
                                            { label: "Medical Allowance", val: "1,250" },
                                            { label: "Special Allowance", val: "5,900" },
                                            { label: "Bonus", val: "8,000" },
                                            { label: "Incentives", val: "5,000" },
                                            { label: "Overtime Pay", val: "2,200" },
                                        ].map(row => (
                                            <tr key={row.label} className="group-hover:bg-slate-50/50 transition-colors">
                                                <td className="py-3.5 text-slate-500 font-medium text-[13px]">{row.label}</td>
                                                <td className="py-3.5 text-right font-black text-slate-800 tabular-nums text-[13.5px]">₹ {row.val}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-6 border-t border-gray-50 flex justify-between items-center bg-gray-50/50 rounded-b-3xl">
                                <span className="font-black text-slate-500 text-[11px] uppercase tracking-wider">Gross Earnings</span>
                                <span className="font-black text-slate-900 text-[19px] tabular-nums">₹ 78,450</span>
                            </div>
                        </div>

                        {/* Deductions Card */}
                        <div className="flex flex-col gap-6">
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col flex-1 group hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                                <div className="p-6 border-b border-gray-50 bg-blue-50/30 rounded-t-3xl text-[#0f4184]">
                                    <h3 className="font-black text-[17px] tracking-tight">Deductions</h3>
                                </div>
                                <div className="p-6 flex-1">
                                    <table className="w-full">
                                        <tbody className="divide-y divide-gray-50">
                                            {[
                                                { label: "Provident Fund (PF)", val: "4,500" },
                                                { label: "Professional Tax", val: "200" },
                                                { label: "Income Tax", val: "900" },
                                                { label: "ESI", val: "500" },
                                                { label: "Loan Deduction", val: "1,000" },
                                                { label: "Loss of Pay", val: "0" },
                                            ].map(row => (
                                                <tr key={row.label} className="group-hover:bg-slate-50/50 transition-colors">
                                                    <td className="py-3.5 text-slate-500 font-medium text-[13px]">{row.label}</td>
                                                    <td className="py-3.5 text-right font-black text-slate-800 tabular-nums text-[13.5px]">₹ {row.val}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="p-6 border-t border-gray-50 flex justify-between items-center bg-gray-50/50 rounded-b-3xl">
                                    <span className="font-black text-slate-500 text-[11px] uppercase tracking-wider">Total Deductions</span>
                                    <span className="font-black text-slate-900 text-[19px] tabular-nums">₹ 9,700</span>
                                </div>
                            </div>

                            {/* Signature Block */}
                            <div className="p-6 flex flex-col items-end gap-2 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                                <div className="font-[signature] italic text-[32px] text-[#0f4184]/20 select-none pb-2 -mr-2">
                                    Authord Smenes
                                </div>
                                <p className="text-[8px] text-slate-400 font-black text-right uppercase tracking-[0.25em] leading-relaxed max-w-[200px]">
                                    This is a system generated payslip and does not require a signature.
                                </p>
                            </div>
                        </div>

                        {/* Net Pay & Attendance */}
                        <div className="flex flex-col gap-6">
                            
                            {/* Net Pay Card */}
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col group hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                                <div className="p-6 border-b border-gray-50 bg-blue-50/30 rounded-t-3xl">
                                    <h3 className="font-black text-[#0f4184] text-[17px] tracking-tight">Net Pay</h3>
                                </div>
                                <div className="p-6">
                                    <table className="w-full mb-6">
                                        <tbody>
                                            <tr>
                                                <td className="py-3 text-slate-500 font-bold text-[13px]">Gross Earnings</td>
                                                <td className="py-3 text-right font-black text-slate-800 tabular-nums text-[14px]">₹ 78,450</td>
                                            </tr>
                                            <tr>
                                                <td className="py-3 text-slate-500 font-bold text-[13px]">Total Deductions</td>
                                                <td className="py-3 text-right font-black text-slate-800 tabular-nums text-[14px]">₹ 9,700</td>
                                            </tr>
                                        </tbody>
                                    </table>

                                    <div className="flex flex-col gap-2 border-t border-gray-100 pt-6 mt-2">
                                        <div className="flex justify-between items-end">
                                            <span className="font-black text-[#0f4184] text-[15px] uppercase tracking-wider mb-1">Net Salary</span>
                                            <span className="font-black text-[#0f4184] text-[34px] tabular-nums tracking-tighter leading-none">₹ 68,750</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-bold tracking-[0.1em] mt-3">
                                            Sixty Eight Thousand Seven Hundred Fifty Only
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Attendance Card */}
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col flex-1 group hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                                <div className="p-6 border-b border-gray-50 bg-blue-50/30 rounded-t-3xl">
                                    <h3 className="font-black text-[#0f4184] text-[17px] tracking-tight">Attendance Summary</h3>
                                </div>
                                <div className="p-6 flex-1 flex flex-col justify-center">
                                    <table className="w-full border-separate border-spacing-y-4">
                                        <tbody>
                                            <tr>
                                                <td className="text-slate-500 font-bold text-[13px]">Total Working days:</td>
                                                <td className="font-black text-slate-800 text-right tabular-nums text-[14px]">23</td>
                                                <td className="text-slate-400 pl-2 font-black text-[10px] uppercase tracking-widest w-12">Days</td>
                                            </tr>
                                            <tr>
                                                <td className="text-slate-500 font-bold text-[13px]">Paid days:</td>
                                                <td className="font-black text-slate-800 text-right tabular-nums text-[14px]">22</td>
                                                <td className="text-slate-400 pl-2 font-black text-[10px] uppercase tracking-widest">Days</td>
                                            </tr>
                                            <tr>
                                                <td className="text-slate-500 font-bold text-[13px]">Leave Days:</td>
                                                <td className="font-black text-slate-800 text-right tabular-nums text-[14px]">1</td>
                                                <td className="text-slate-400 pl-2 font-black text-[10px] uppercase tracking-widest">Days</td>
                                            </tr>
                                            <tr>
                                                <td className="text-slate-500 font-bold text-[13px]">Overtime Hours:</td>
                                                <td className="font-black text-slate-800 text-right tabular-nums text-[14px]">3</td>
                                                <td className="text-slate-400 pl-2 font-black text-[10px] uppercase tracking-widest">Hours</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                        
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Payslip;
