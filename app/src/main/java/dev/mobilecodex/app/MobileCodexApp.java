package dev.mobilecodex.app;

import android.app.Application;

public final class MobileCodexApp extends Application {
    private Engine engine;
    private ErrorReports reports;
    @Override public void onCreate() { super.onCreate(); AppLanguage.initialize(this); reports = new ErrorReports(this); engine = new Engine(this); }
    ErrorReports reports() { return reports; }
    public Engine engine() { return engine; }
}
