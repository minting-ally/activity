package com.example.controller;


import com.example.bean.ResultDTO;
import com.example.entity.Activity;
import com.example.service.IActivityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * <p>
 *  前端控制器
 * </p>
 *
 * @author 
 * @since 2025-11-27
 */
@RestController
@RequestMapping("/activity")
public class ActivityController {

    @Autowired
    IActivityService activityService;


    /**
     * 创建活动
     * @param activity
     * @return
     */
    @PostMapping("/create")
    public ResultDTO createActivity(@RequestBody Activity activity){
        activityService.create(activity);
        return ResultDTO.success("创建成功");
    }

    /**
     * 获取活动详情
     * @param id
     * @return
     */
    @GetMapping("/detail/{id}")
    public ResultDTO getActivityDetail(@PathVariable("id") Integer id){
        Activity activity = activityService.getActivityDetail(id);
        if (activity == null) {
            return ResultDTO.error("活动不存在");
        }
        return ResultDTO.success(activity);
    }

    /**
     * 获取所有的活动
     * @param name
     * @param userId
     * @return
     */
    @GetMapping("/getAllActivity")
    public ResultDTO getAllActivity(String name, Integer userId){
        List<Activity> list = activityService.getAllActivity(name, userId);
        return ResultDTO.success(list);
    }

    /**
     * 获取我创建的活动
     * @param userId
     * @return
     */
    @GetMapping("/getMyCreateActivity")
    public ResultDTO getMyCreateActivity(Integer userId) {
        List<Activity> list = activityService.getMyCreateActivity(userId);
        return ResultDTO.success(list);
    }

    /**
     * 获取我加入的活动（未审核/审核通过/审核不通过）
     * @param userId
     * @param auditState
     * @return
     */
    @GetMapping("/getMyJoinActivity")
    public ResultDTO getMyJoinActivity(Integer userId, String auditState) {
        List<Activity> list = activityService.getMyJoinActivity(userId, auditState);
        return ResultDTO.success(list);
    }

}
