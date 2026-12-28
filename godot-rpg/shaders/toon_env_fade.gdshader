shader_type spatial;
render_mode cull_back, ambient_light_disabled, specular_disabled;
// Same look as toon_env plus a fade near the camera. Discard costs early depth testing, so only slim props use it.
#define NEAR_FADE
#include "toon_env_body.gdshaderinc"
