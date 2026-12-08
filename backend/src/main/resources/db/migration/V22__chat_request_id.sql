-- 1-Pager 031: 같은 질문 재전송을 한 번만 저장한다(사용자 메시지 행에만 채움).
ALTER TABLE koktelo.support_chat_messages ADD COLUMN request_id UUID;
CREATE UNIQUE INDEX uk_chat_messages_request
    ON koktelo.support_chat_messages (chat_id, request_id) WHERE request_id IS NOT NULL;
