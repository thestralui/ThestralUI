// Simulator review only. Suppress UIKit's opening transitions in both hosts.
// The system still chooses, lays out and renders the material.
#import <UIKit/UIKit.h>

#if !TARGET_OS_SIMULATOR
#error Instant requires an iOS simulator
#endif

__attribute__((constructor)) static void disableTransitions(void) {
  dispatch_async(dispatch_get_main_queue(), ^{
    [UIView setAnimationsEnabled:NO];
    NSString *path = [NSHomeDirectory() stringByAppendingPathComponent:@"Documents/review-animation"];
    [@"transitions off" writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil];
  });
}
