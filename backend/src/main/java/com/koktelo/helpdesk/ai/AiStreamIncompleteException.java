package com.koktelo.helpdesk.ai;

public class AiStreamIncompleteException extends AiReplyException {

    public AiStreamIncompleteException() {
        super("exaone_incomplete", true);
    }
}
