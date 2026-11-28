Import("env")
from pathlib import Path
import shutil
def export_firmware(source, target, env):
    output = Path(env.subst("$PROJECT_DIR")) / "firmware"
    output.mkdir(exist_ok=True)
    for suffix in ("bin", "elf"):
        shutil.copy2(Path(env.subst("$BUILD_DIR")) / (env.subst("${PROGNAME}") + "." + suffix), output / ("firmware." + suffix))
env.AddPostAction("$BUILD_DIR/${PROGNAME}.bin", export_firmware)
