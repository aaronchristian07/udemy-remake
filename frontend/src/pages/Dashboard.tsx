import { Search } from "react-feather"
import { useAuthStore } from "../stores/authStore"
import CourseItem from "../components/CourseItem"

const Dashboard = () => {
    const user = useAuthStore.getState().user

    const courseData = [
        {id: 1, category: "Fruit", title: "Apple", difficulty: "Beginner", modules: 1, learners: 1, price: 42},
        {id: 2, category: "Food", title: "Banana", difficulty: "Advanced", modules: 2, learners: 2, price: 50},
        {id: 3, category: "Snack", title: "Cherry", difficulty: "Intermediate", modules: 3, learners: 3, price: 22},
        {id: 4, category: "Fruit", title: "Apple", difficulty: "Beginner", modules: 1, learners: 1, price: 42},
        {id: 5, category: "Food", title: "Banana", difficulty: "Advanced", modules: 2, learners: 2, price: 50},
        {id: 6, category: "Snack", title: "Cherry", difficulty: "Intermediate", modules: 3, learners: 3, price: 22},
        {id: 7, category: "Fruit", title: "Apple", difficulty: "Beginner", modules: 1, learners: 1, price: 42},
        {id: 8, category: "Food", title: "Banana", difficulty: "Advanced", modules: 2, learners: 2, price: 50},
        {id: 9, category: "Snack", title: "Cherry", difficulty: "Intermediate", modules: 3, learners: 3, price: 22},
    ]

    return(
        <div className="bg-[#141414] h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#000000]">
            <p className="font-serif text-white text-lg tracking-widest">COURSE CATALOG</p>
            <p className="font-serif text-white text-5xl my-5">Back at it, {user?.username ?? "Pupil"}</p>
            
            <div className="my-5 w-3/5 border-2 border-[#666666] rounded-lg p-3 flex items-center gap-4">
                <Search size={20}/>
                <input
                    type="text"
                    className="w-full focus:outline-none font-serif text-lg tracking-wide placeholder:font-serif placeholder:text-lg placeholder:tracking-wide"
                    placeholder="E.g. How to split an atom..."
                />
            </div>
            <div className="h-8"></div>

            <div className="grid grid-flow-row grid-cols-5 gap-4 w-4/5">
                {
                    courseData.map((item) => (
                        <CourseItem
                            key={item.id}
                            category={item.category}
                            title={item.title}
                            difficulty={item.difficulty}
                            modules={item.modules}
                            learners={item.learners}
                            price={item.price}
                        />
                    ))
                }
            </div>
        </div>
    )
}

export default Dashboard