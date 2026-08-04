from datetime import datetime

from pydantic import BaseModel, Field


class UserContext(BaseModel):
    user_id: int
    role: str
    
    @property
    def is_lecturer(self) -> bool:
        return self.role == "lecturer"


class AISession(BaseModel):
    id: str
    user_id: int
    course_id: int | None
    title: str
    created_at: datetime


class AIMessage(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    created_at: datetime


class CourseSummary(BaseModel):
    course_id: int
    title: str
    category: str = ""
    level: str = ""
    price: int = 0
    short_description: str = ""
    thumbnail_url: str = ""
    lecturer_username: str = ""
    rating: float = 0.0
    module_titles: list[str] = Field(default_factory=list)


class DocumentChunk(BaseModel):
    course_id: int
    document_id: int
    chunk_index: int
    chunk: str


class RecommendResult(BaseModel):
    reply: str
    course_ids: list[int]



class CreateSessionRequest(BaseModel):
    course_id: int | None = None


class ChatCourseRequest(BaseModel):
    session_id: str
    course_id: int
    message: str = Field(min_length=1, max_length=4000)


class ChatRecommendRequest(BaseModel):
    session_id: str
    message: str = Field(min_length=1, max_length=4000)
