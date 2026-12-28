# Detox recognizes React Native views by package name when reading labels from their children.
-keep,allowshrinking,allowoptimization class com.facebook.react.** extends android.view.View

# The pinned Detox test APK links these Kotlin runtime declarations from the separate app APK.
# R8 TraceReferences identified the members beyond the vendor app rules.
-keep,allowoptimization class kotlin.NoWhenBranchMatchedException {
    public <init>();
}
-keep,allowoptimization class kotlin.Pair {
    public <init>(java.lang.Object, java.lang.Object);
    public java.lang.Object component1();
    public java.lang.Object component2();
    public java.lang.Object getFirst();
    public java.lang.Object getSecond();
}
-keep,allowoptimization class kotlin.Result$Companion {}
-keep,allowoptimization class kotlin.Result {
    public static java.lang.Object constructor-impl(java.lang.Object);
    kotlin.Result$Companion Companion;
}
-keep,allowoptimization class kotlin.ResultKt {
    public static void throwOnFailure(java.lang.Object);
}
-keep,allowoptimization class kotlin.TuplesKt {
    public static kotlin.Pair to(java.lang.Object, java.lang.Object);
}
-keep,allowoptimization class kotlin.Unit {
    kotlin.Unit INSTANCE;
}
-keep,allowoptimization interface kotlin.coroutines.Continuation {
    public void resumeWith(java.lang.Object);
}
-keep,allowoptimization class kotlin.coroutines.intrinsics.IntrinsicsKt {}
-keep,allowoptimization class kotlin.coroutines.intrinsics.IntrinsicsKt__IntrinsicsJvmKt {
    public static kotlin.coroutines.Continuation intercepted(kotlin.coroutines.Continuation);
}
-keep,allowoptimization class kotlin.coroutines.intrinsics.IntrinsicsKt__IntrinsicsKt {
    public static java.lang.Object getCOROUTINE_SUSPENDED();
}
-keep,allowoptimization class kotlin.coroutines.jvm.internal.Boxing {
    public static java.lang.Boolean boxBoolean(boolean);
    public static java.lang.Integer boxInt(int);
}
-keep,allowoptimization class kotlin.coroutines.jvm.internal.ContinuationImpl {
    public <init>(kotlin.coroutines.Continuation);
    protected java.lang.Object invokeSuspend(java.lang.Object);
}
-keep,allowoptimization class kotlin.coroutines.jvm.internal.DebugProbesKt {
    public static void probeCoroutineSuspended(kotlin.coroutines.Continuation);
}
-keep,allowoptimization class kotlin.coroutines.jvm.internal.SuspendLambda {
    public <init>(int, kotlin.coroutines.Continuation);
    public kotlin.coroutines.Continuation create(java.lang.Object, kotlin.coroutines.Continuation);
    protected java.lang.Object invokeSuspend(java.lang.Object);
}
-keep,allowoptimization interface kotlin.enums.EnumEntries {}
-keep,allowoptimization class kotlin.enums.EnumEntriesKt {
    public static kotlin.enums.EnumEntries enumEntries(java.lang.Enum[]);
}
-keep,allowoptimization interface kotlinx.coroutines.CancellableContinuation {}
-keep,allowoptimization class kotlinx.coroutines.CancellableContinuationImpl {
    public <init>(kotlin.coroutines.Continuation, int);
    public java.lang.Object getResult();
    public void initCancellability();
}
-keep,allowoptimization interface kotlinx.coroutines.CoroutineScope {}
-keep,allowoptimization class kotlinx.coroutines.Dispatchers {
    public static kotlinx.coroutines.MainCoroutineDispatcher getMain();
}
-keep,allowoptimization class kotlinx.coroutines.MainCoroutineDispatcher {}
