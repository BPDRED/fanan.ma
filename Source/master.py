# Run inside Blender 4.5 in background mode.
import bpy, os, sys, math
from mathutils import Vector
out=os.path.abspath(sys.argv[-1])
for name in ['Cups','Porsche','Tea']:
    target=os.path.join(out,'Montlhery-'+name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=30
    scene.frame_start=1
    scene.frame_end=121
    bpy.ops.import_scene.gltf(filepath=target+'.glb',import_pack_images=True)
    def xyz():
        pts=[o.matrix_world @ Vector(v) for o in scene.objects if o.type=='MESH' for v in o.bound_box]
        return [round(max(p[k] for p in pts)-min(p[k] for p in pts),3) for k in range(3)]
    scene.frame_set(1)
    print('CLOSED',name,xyz(),flush=True)
    scene.frame_set(85)
    print('OPEN',xyz(),flush=True)
    print('IMAGES',[(im.name,im.packed_file is not None) for im in bpy.data.images],flush=True)
    assert xyz()[2]>.73
    bpy.ops.wm.usd_export(filepath=target+'.usdz',export_animation=False,export_textures=True,export_materials=True,convert_orientation=True,export_global_up_selection='Y',export_global_forward_selection='NEGATIVE_Z',generate_materialx_network=False)
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='CENTIMETERS'
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.22,.22,.22)
    def aim(o,at):
        o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
    for pos,e,size in [((-.66,-.95,1.32),28,.82),((.79,-.55,.74),9,.7),((.59,.65,1.19),22,.68)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.energy=e
        lamp.data.size=size
        aim(lamp,(0,0,.32))
    bpy.ops.object.camera_add(location=(-.45,-2.04,.91))
    scene.camera=bpy.context.object
    scene.camera.data.lens=68
    aim(scene.camera,(0,0,.40))
    scene.render.resolution_x=1200
    scene.render.resolution_y=1400
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.region_3d.view_distance=1.42
                view.region_3d.view_location=(0,0,.38)
                view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
                view.overlay.show_overlays=False
                view.shading.color_type='TEXTURE'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=target+'.blend',compress=True)
