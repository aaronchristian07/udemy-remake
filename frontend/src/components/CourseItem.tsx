import { ArrowRight, Users } from "react-feather";

interface CourseItemProps {
    category: string;
    title: string;
    difficulty: string;
    modules: number;
    learners: number;
    price: number;
}

const CourseItem = ({category, title, difficulty, modules, learners, price}: CourseItemProps) => {
    return (
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800 bg-[#1b1b1b] text-zinc-100 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#c67c5e]/60 hover:shadow-[0_8px_30px_rgb(0,0,0,0.5)] hover:shadow-[#c67c5e]/[0.03]">
            <div className="overflow-hidden">
                <img 
                src="/images/thumbnail.png" 
                alt="Thumbnail" 
                className="w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
            </div>

            <div className="flex flex-col flex-grow p-5">
                <span className="font-serif text-xs font-semibold uppercase tracking-widest text-[#c67c5e] mb-2">
                {category}
                </span>
                
                <h3 className="font-serif text-xl font-medium text-white mb-4 line-clamp-2 group-hover:text-amber-100 transition-colors">
                {title}
                </h3>
                
                <div className="mt-auto">
                <p className="font-sans text-xs text-zinc-400 font-medium tracking-wide mb-3">
                    {difficulty} <span className="text-zinc-600mx-1.5">•</span> {modules} modules
                </p>
                
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Users size={14} className="text-zinc-500" /> 
                    <span>{learners} learners</span>
                </div>
                
                <hr className="border-zinc-800/80 my-4" />
                
                <div className="flex items-center justify-between">
                    <span className="font-serif text-2xl font-semibold text-white">
                    ${price}
                    </span>
                    
                    <div className="font-sans text-xs uppercase tracking-wider text-zinc-400 group-hover:text-[#c67c5e] transition-colors flex items-center gap-1">
                    Explore
                    <ArrowRight size={14} />
                    </div>
                </div>
                </div>

            </div>
            </div>
    )
}

export default CourseItem;