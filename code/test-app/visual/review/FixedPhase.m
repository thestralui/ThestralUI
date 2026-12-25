// Simulator-only companion to the side-by-side review. Load into each host
// at launch. Never link this into the test app or a distributed framework.
#import <UIKit/UIKit.h>
#import <QuartzCore/QuartzCore.h>

#if !TARGET_OS_SIMULATOR
#error FixedPhase requires an iOS simulator
#endif

// The activity indicator animates its image and tint together. The insertion
// point animates opacity. Both publish their start time after the first commit.
static BOOL freezeLayer(CALayer *layer, Class control, BOOL inside) {
  inside = inside || [layer.delegate isKindOfClass:control];
  if (inside) {
    for (NSString *key in layer.animationKeys) {
      CAAnimation *animation = [layer animationForKey:key];
      if (![animation isKindOfClass:CAKeyframeAnimation.class] ||
          animation.repeatCount <= 1 || animation.beginTime <= 0 ||
          !isfinite(animation.duration) || animation.duration <= 0) continue;

      // The cursor also grows into place when the keyboard opens. Let that
      // transition finish before pausing the layer's repeating blink.
      CFTimeInterval now = [layer convertTime:CACurrentMediaTime() fromLayer:nil];
      if (now < animation.beginTime + animation.duration) continue;

      // Sample halfway through the first of eight spokes, away from a keyframe
      // boundary. The insertion point is fully visible at this phase too.
      [CATransaction begin];
      [CATransaction setDisableActions:YES];
      layer.speed = 0;
      layer.timeOffset = animation.beginTime + animation.duration / 16;
      [CATransaction commit];
      return YES;
    }
  }
  for (CALayer *child in layer.sublayers) {
    if (freezeLayer(child, control, inside)) return YES;
  }
  return NO;
}

__attribute__((constructor)) static void startReviewClock(void) {
  dispatch_async(dispatch_get_main_queue(), ^{
    NSDictionary *env = NSProcessInfo.processInfo.environment;
    NSString *sample = env[@"REVIEW_FREEZE"];
    Class control = nil;
    if ([sample isEqualToString:@"Spinner"]) control = UIActivityIndicatorView.class;
    if ([sample isEqualToString:@"Field"]) control = UITextField.class;
    if (!control) return;

    NSDate *deadline = [NSDate dateWithTimeIntervalSinceNow:12];
    [NSTimer scheduledTimerWithTimeInterval:0.05 repeats:YES block:^(NSTimer *timer) {
      if (deadline.timeIntervalSinceNow < 0) {
        [timer invalidate];
        return;
      }
      for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if (![scene isKindOfClass:UIWindowScene.class]) continue;
        for (UIWindow *window in ((UIWindowScene *)scene).windows) {
          if (!freezeLayer(window.layer, control, NO)) continue;
          [timer invalidate];
          NSString *path = [NSHomeDirectory() stringByAppendingPathComponent:@"Documents/frozen-phase"];
          [sample writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil];
          return;
        }
      }
    }];
  });
}
