package com.koktelo.auth.service;

record PasswordResetMailRequested(String email, String link) {

    @Override
    public String toString() {
        return "PasswordResetMailRequested[***]";
    }
}
